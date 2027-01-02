-- Ligação do site com o Gestor, parte 2: frases do catálogo editadas no Gestor. Só cria uma tabela nova.
-- Guarda apenas o que foi mudado; sem linha aqui, o site usa o texto original dele.
create table public.site_textos (
  id text primary key check (id ~ '^[a-z0-9]+([.-][a-z0-9]+)*$' and length(id) <= 60),
  texto text not null check (length(btrim(texto)) between 1 and 500),
  atualizado_em timestamptz not null default now()
);
comment on table public.site_textos is 'Frases que o site mostra para todo mundo. Nunca guardar aqui nada interno.';
alter table public.site_textos enable row level security;
revoke all on public.site_textos from public, anon, authenticated;
grant select on public.site_textos to anon;
grant select, insert, update, delete on public.site_textos to authenticated;
create policy "site: ler textos" on public.site_textos for select to anon, authenticated using (true);
create policy "gestor: cuidar dos textos" on public.site_textos for all to authenticated using ((select site_interno.cuida_do_site())) with check ((select site_interno.cuida_do_site()));
