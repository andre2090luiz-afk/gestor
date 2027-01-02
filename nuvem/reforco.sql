-- Reforço de segurança. As regras de acesso já barram tudo; aqui saem também as permissões que ninguém usa.
revoke all on public.stores, public.profiles, public.precos, public.ml_conta from anon;
revoke truncate, references, trigger on public.stores, public.profiles, public.precos from authenticated;
revoke all on public.ml_conta from authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
