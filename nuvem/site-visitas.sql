-- Ligação do site com o Gestor, parte 3: endereço do catálogo e contagem de visitas. Só cria coisas novas.
-- A contagem guarda apenas dois números por dia. Nada sobre a pessoa: nem IP, nem aparelho, nem cookie.
create table public.site_visitas (
  dia date primary key,
  pessoas integer not null default 0 check (pessoas >= 0),
  acessos integer not null default 0 check (acessos >= 0)
);
comment on table public.site_visitas is 'pessoas = aparelhos diferentes no dia; acessos = vezes que o catálogo foi aberto.';
create table public.site_endereco (
  id text primary key default 'catalogo' check (id = 'catalogo'),
  endereco text not null check (endereco ~ '^https://[a-z0-9.-]+$')
);
alter table public.site_visitas enable row level security;
alter table public.site_endereco enable row level security;
revoke all on public.site_visitas, public.site_endereco from public, anon, authenticated;
grant select on public.site_visitas, public.site_endereco to authenticated;
create policy "gestor: ver visitas" on public.site_visitas for select to authenticated using ((select site_interno.cuida_do_site()));
create policy "gestor: ver endereco" on public.site_endereco for select to authenticated using ((select site_interno.cuida_do_site()));

-- O visitante só consegue somar um; não lê nem altera a contagem. O limite por dia evita número absurdo de robô.
create function public.site_visita(p_primeira boolean) returns void language sql security definer set search_path = '' as $$
  insert into public.site_visitas as v (dia, pessoas, acessos) values (site_interno.hoje(), case when p_primeira then 1 else 0 end, 1)
  on conflict (dia) do update set pessoas = v.pessoas + excluded.pessoas, acessos = v.acessos + 1 where v.acessos < 20000
$$;
revoke all on function public.site_visita(boolean) from public, anon, authenticated;
grant execute on function public.site_visita(boolean) to anon;
