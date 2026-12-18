-- Gestor PrintAR 3D — preços automáticos do "Onde comprar" (v5.30)
-- Rodar UMA vez no Supabase: SQL Editor → colar tudo → Run.

-- 1) Preços lidos pelo robô (um por link salvo). O app só LÊ; quem grava é o robô.
create table if not exists public.precos (
  store_id uuid not null,
  url text not null,
  loja text,
  ref text,                 -- código do anúncio (ex.: MLB1234567890)
  titulo text,
  price numeric,            -- preço de agora
  prev_price numeric,       -- preço anterior (diferente do de agora)
  prev_at timestamptz,      -- quando o preço anterior foi visto
  checked_at timestamptz,   -- última conferência
  ok boolean not null default true,
  erro text,
  primary key (store_id, url)
);
alter table public.precos enable row level security;
grant select on public.precos to authenticated;
drop policy if exists "precos: ler da minha loja" on public.precos;
create policy "precos: ler da minha loja" on public.precos for select using (store_id = public.my_store());

-- 2) Ligação com o Mercado Livre (só o robô lê; ninguém mais tem acesso)
create table if not exists public.ml_conta (
  id int primary key default 1,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  ml_user bigint,
  updated_at timestamptz default now()
);
alter table public.ml_conta enable row level security;  -- sem regra = ninguém do app lê
