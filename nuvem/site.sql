-- Ligação do site com o Gestor PrintAR 3D, parte 1. Só cria coisas novas: nada do Gestor é alterado.
--   Vitrine: o site lê só o que está publicado.
--   Caixa de entrada: o site entrega por uma função e não consegue ler nada de volta.

-- 1. Retrato de segurança do que existe hoje, fora do alcance da internet.
create schema copia_gestor;
revoke all on schema copia_gestor from public, anon, authenticated;
create table copia_gestor.stores_2027_01_01 as select * from public.stores;
create table copia_gestor.profiles_2027_01_01 as select * from public.profiles;
alter table copia_gestor.stores_2027_01_01 enable row level security;
alter table copia_gestor.profiles_2027_01_01 enable row level security;

-- 2. Quem cuida do site: conta aprovada da loja da PrintAR. Conta nova, sem aprovação, não publica nada.
create schema site_interno;
revoke all on schema site_interno from public, anon, authenticated;
create table site_interno.loja (unica boolean primary key default true check (unica), store_id uuid not null);
alter table site_interno.loja enable row level security;
insert into site_interno.loja (store_id) select id from public.stores order by length(data::text) desc limit 1;

create function site_interno.cuida_do_site() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p, site_interno.loja l
    where p.id = auth.uid() and (p.approved or p.is_admin) and coalesce(p.store_id, p.id) = l.store_id
  )
$$;
create function site_interno.hoje() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'America/Cuiaba')::date $$;
revoke all on function site_interno.cuida_do_site(), site_interno.hoje() from public;
grant execute on function site_interno.cuida_do_site(), site_interno.hoje() to anon, authenticated;

-- 3. Vitrine
create table public.site_pecas (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(id) <= 80),
  projeto_id text not null unique,
  nome text not null check (length(nome) between 2 and 120),
  plaquinha text check (length(plaquinha) <= 30),
  categoria text not null check (length(categoria) between 2 and 60),
  descricao text not null default '' check (length(descricao) <= 2000),
  dimensoes text check (length(dimensoes) <= 80),
  material text check (length(material) <= 40),
  preco numeric(10, 2) not null check (preco > 0),
  em_estoque boolean not null default false,
  cores jsonb not null default '[]' check (jsonb_typeof(cores) = 'array'),
  fotos jsonb not null default '{}' check (jsonb_typeof(fotos) = 'object'),
  epocas text[] not null default '{}',
  ordem_vendidos integer,
  publicado boolean not null default false,
  publicado_em timestamptz,
  atualizado_em timestamptz not null default now()
);
comment on table public.site_pecas is 'Peças que o site mostra. Nunca guardar aqui custo, quantidade em estoque, fila ou cliente.';
create table public.site_avaliacoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(nome) between 2 and 80),
  nota smallint not null check (nota between 1 and 5),
  comentario text not null check (length(comentario) between 3 and 500),
  aprovada_em timestamptz not null default now()
);
comment on table public.site_avaliacoes is 'Só entram avaliações já aprovadas no Gestor. Sem contato do cliente.';
create table public.site_sorteios (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(titulo) between 3 and 120),
  premio text not null check (length(premio) <= 500),
  regras text[] not null check (cardinality(regras) > 0),
  ate date not null,
  ativo boolean not null default false
);

-- 4. Caixa de entrada
create table public.site_entradas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('pedido', 'ideia', 'avaliacao', 'novidades', 'sorteio')),
  situacao text not null default 'pendente' check (situacao in ('pendente', 'aceita', 'recusada')),
  nome text not null,
  contato text,
  dados jsonb not null,
  criada_em timestamptz not null default now(),
  vista_em timestamptz
);
create index site_entradas_criada on public.site_entradas (criada_em desc);
create unique index site_entradas_um_por_sorteio on public.site_entradas ((dados ->> 'sorteio'), lower(contato)) where tipo = 'sorteio';

-- 5. Permissões
alter table public.site_pecas enable row level security;
alter table public.site_avaliacoes enable row level security;
alter table public.site_sorteios enable row level security;
alter table public.site_entradas enable row level security;
revoke all on public.site_pecas, public.site_avaliacoes, public.site_sorteios, public.site_entradas from public, anon, authenticated;
grant select on public.site_pecas, public.site_avaliacoes, public.site_sorteios to anon;
grant select, insert, update, delete on public.site_pecas, public.site_avaliacoes, public.site_sorteios to authenticated;
grant select, delete, update (situacao, vista_em) on public.site_entradas to authenticated;

create policy "site: ler publicadas" on public.site_pecas for select to anon, authenticated using (publicado);
create policy "site: ler avaliacoes" on public.site_avaliacoes for select to anon, authenticated using (true);
create policy "site: ler sorteio aberto" on public.site_sorteios for select to anon, authenticated using (ativo and ate >= site_interno.hoje());
create policy "gestor: cuidar das pecas" on public.site_pecas for all to authenticated using ((select site_interno.cuida_do_site())) with check ((select site_interno.cuida_do_site()));
create policy "gestor: cuidar das avaliacoes" on public.site_avaliacoes for all to authenticated using ((select site_interno.cuida_do_site())) with check ((select site_interno.cuida_do_site()));
create policy "gestor: cuidar dos sorteios" on public.site_sorteios for all to authenticated using ((select site_interno.cuida_do_site())) with check ((select site_interno.cuida_do_site()));
create policy "gestor: cuidar das entradas" on public.site_entradas for all to authenticated using ((select site_interno.cuida_do_site())) with check ((select site_interno.cuida_do_site()));

-- 6. A única porta de entrada do site. Confere tudo de novo, põe o preço da vitrine e não devolve nada.
create function public.site_enviar(p_tipo text, p_nome text, p_contato text, p_dados jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_nome text := btrim(coalesce(p_nome, ''));
  v_contato text := nullif(btrim(coalesce(p_contato, '')), '');
  v_dados jsonb;
  v_itens jsonb := '[]';
  v_total numeric := 0;
  v_item jsonb;
  v_peca record;
  v_qtd integer;
begin
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' or length(p_dados::text) > 40000 then raise exception 'dados invalidos'; end if;
  if length(v_nome) not between 2 and 80 then raise exception 'nome invalido'; end if;
  if p_tipo = 'avaliacao' then v_contato := null;
  elsif v_contato is null or length(v_contato) > 120
     or not (v_contato ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or (v_contato ~ '^[\d\s()+.-]+$' and length(regexp_replace(v_contato, '\D', '', 'g')) between 10 and 13))
  then raise exception 'contato invalido'; end if;

  -- Freio contra robôs: uma fila por vez, com limite geral e por contato.
  perform pg_advisory_xact_lock(7203301);
  if (select count(*) from public.site_entradas where criada_em > now() - interval '10 minutes') >= 60
     or (v_contato is not null and (select count(*) from public.site_entradas where criada_em > now() - interval '10 minutes' and lower(contato) = lower(v_contato)) >= 6)
  then raise exception 'muitos envios'; end if;

  if p_tipo = 'pedido' then
    if jsonb_typeof(p_dados -> 'itens') is distinct from 'array' or jsonb_array_length(p_dados -> 'itens') not between 1 and 50 then raise exception 'itens invalidos'; end if;
    for v_item in select value from jsonb_array_elements(p_dados -> 'itens') loop
      select id, projeto_id, nome, preco, cores into v_peca from public.site_pecas where id = v_item ->> 'peca' and publicado;
      if not found then raise exception 'peca indisponivel'; end if;
      if coalesce(v_item ->> 'quantidade', '') !~ '^[1-9]\d?$' then raise exception 'quantidade invalida'; end if;
      v_qtd := (v_item ->> 'quantidade')::integer;
      if not exists (select 1 from jsonb_array_elements(v_peca.cores) c where c ->> 'id' = v_item ->> 'cor') then raise exception 'cor indisponivel'; end if;
      v_total := v_total + v_peca.preco * v_qtd;
      v_itens := v_itens || jsonb_build_object('peca', v_peca.id, 'projeto', v_peca.projeto_id, 'nome', v_peca.nome, 'cor', v_item ->> 'cor', 'quantidade', v_qtd, 'preco', v_peca.preco, 'observacao', left(btrim(coalesce(v_item ->> 'observacao', '')), 300));
    end loop;
    v_dados := jsonb_build_object('itens', v_itens, 'total', v_total);
  elsif p_tipo = 'ideia' then
    if length(btrim(coalesce(p_dados ->> 'descricao', ''))) not between 5 and 1000 then raise exception 'descricao invalida'; end if;
    if p_dados ->> 'foto' is not null and p_dados ->> 'foto' !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$' then raise exception 'foto invalida'; end if;
    v_dados := jsonb_build_object('descricao', btrim(p_dados ->> 'descricao'), 'foto', p_dados ->> 'foto');
  elsif p_tipo = 'avaliacao' then
    if coalesce(p_dados ->> 'nota', '') !~ '^[1-5]$' then raise exception 'nota invalida'; end if;
    if length(btrim(coalesce(p_dados ->> 'comentario', ''))) not between 3 and 500 then raise exception 'comentario invalido'; end if;
    v_dados := jsonb_build_object('nota', (p_dados ->> 'nota')::integer, 'comentario', btrim(p_dados ->> 'comentario'));
  elsif p_tipo = 'novidades' then
    -- Guarda o texto exato que a pessoa aceitou; a data é a do servidor.
    v_dados := jsonb_strip_nulls(jsonb_build_object('novidades', left(nullif(btrim(p_dados ->> 'novidades'), ''), 300), 'sorteios', left(nullif(btrim(p_dados ->> 'sorteios'), ''), 300)));
    if v_dados = '{}' then raise exception 'sem aceite'; end if;
  elsif p_tipo = 'sorteio' then
    if nullif(btrim(p_dados ->> 'regras'), '') is null then raise exception 'sem aceite'; end if;
    if not exists (select 1 from public.site_sorteios s where s.id::text = p_dados ->> 'sorteio' and s.ativo and s.ate >= site_interno.hoje()) then raise exception 'sorteio fechado'; end if;
    v_dados := jsonb_build_object('sorteio', p_dados ->> 'sorteio', 'regras', left(btrim(p_dados ->> 'regras'), 300));
  else
    raise exception 'tipo invalido';
  end if;

  insert into public.site_entradas (tipo, nome, contato, dados) values (p_tipo, v_nome, v_contato, v_dados)
  on conflict do nothing; -- quem já está no sorteio não entra duas vezes
end $$;
revoke all on function public.site_enviar(text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.site_enviar(text, text, text, jsonb) to anon, authenticated;

-- 7. Fotos: as da vitrine são públicas; as que o cliente manda só o Gestor abre.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('site-vitrine', 'site-vitrine', true, 3145728, array['image/webp', 'image/jpeg', 'image/avif']),
  ('site-recebidas', 'site-recebidas', false, 3145728, array['image/jpeg']);

create function site_interno.cabe_mais_foto() returns boolean language sql volatile security definer set search_path = '' as $$
  select count(*) filter (where created_at > now() - interval '10 minutes') < 30 and count(*) < 1000 from storage.objects where bucket_id = 'site-recebidas'
$$;
revoke all on function site_interno.cabe_mais_foto() from public;
grant execute on function site_interno.cabe_mais_foto() to anon, authenticated;

create policy "site: mandar foto da ideia" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'site-recebidas' and name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$' and site_interno.cabe_mais_foto());
create policy "gestor: abrir fotos recebidas" on storage.objects for select to authenticated using (bucket_id = 'site-recebidas' and (select site_interno.cuida_do_site()));
create policy "gestor: apagar fotos recebidas" on storage.objects for delete to authenticated using (bucket_id = 'site-recebidas' and (select site_interno.cuida_do_site()));
create policy "gestor: fotos da vitrine" on storage.objects for all to authenticated
  using (bucket_id = 'site-vitrine' and (select site_interno.cuida_do_site())) with check (bucket_id = 'site-vitrine' and (select site_interno.cuida_do_site()));
