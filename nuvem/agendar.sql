-- Agenda o robô dos preços para TODO DIA às 6h de Cuiabá (10h UTC).
-- Antes: Database → Extensions → ligar "pg_cron" e "pg_net".
-- Troque SEU-CODIGO-SECRETO pelo mesmo valor do segredo CRON_SECRET da função "precos".
select cron.unschedule('precos-diario') where exists (select 1 from cron.job where jobname = 'precos-diario');
select cron.schedule('precos-diario', '0 10 * * *', $$
  select net.http_post(
    url := 'https://hseocpmyyibpqgiwennk.supabase.co/functions/v1/precos',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron', 'SEU-CODIGO-SECRETO'),
    body := '{"acao":"conferir_todas"}'::jsonb,
    timeout_milliseconds := 60000
  );
$$);
