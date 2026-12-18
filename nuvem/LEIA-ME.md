# Robô dos preços do "Onde comprar" (Gestor 5.30)

O robô mora na nuvem do Gestor (Supabase, projeto `hseocpmyyibpqgiwennk`). Todo dia às 6h de Cuiabá ele abre
cada link do Mercado Livre salvo no "Onde comprar", lê o preço e guarda na tabela `precos`. O Gestor só mostra.
Enquanto o robô não estiver instalado, o Gestor fica igual a antes (nada quebra).

Arquivos:
- `precos.sql`: cria as tabelas `precos` e `ml_conta` (rodar 1 vez).
- `COLAR-NO-SUPABASE-precos.ts`: o robô inteiro num arquivo só, para colar no editor do Supabase
  (gerado por `node tools/juntar_robo.js` a partir de `functions/precos/lib.js` + `index.ts`).
- `agendar.sql`: agenda o robô todo dia às 6h (10h UTC).

## Passo a passo (feito uma vez)

1. **App no Mercado Livre** — https://developers.mercadolivre.com.br → entrar com a conta do ML → "Criar aplicação".
   - Nome: Gestor PrintAR. URI de redirect: `https://andre2090luiz-afk.github.io/gestor/`
   - Não precisa marcar nenhum tópico de notificação. Ao salvar, o ML mostra **Client ID** e **Client Secret**.
2. **Tabelas** — Supabase → SQL Editor → colar `precos.sql` → Run.
3. **Segredos** — Supabase → Edge Functions → Secrets → adicionar:
   `ML_CLIENT_ID` (o Client ID), `ML_CLIENT_SECRET` (o Client Secret), `CRON_SECRET` (uma senha inventada, só letras e números).
4. **Robô** — Edge Functions → Deploy a new function → Via Editor → nome `precos` → colar `COLAR-NO-SUPABASE-precos.ts` → Deploy.
   Depois, em Details da função, **desligar "Verify JWT"** (o robô confere sozinho quem está chamando; sem isso o agendamento é barrado).
5. **Agendamento** — Database → Extensions → ligar `pg_cron` e `pg_net`. SQL Editor → colar `agendar.sql`,
   trocar `SEU-CODIGO-SECRETO` pela mesma senha do `CRON_SECRET` → Run.
6. **Ligar** — no Gestor, abrir qualquer "Onde comprar" → "Ligar o Mercado Livre" → entrar e autorizar. Volta sozinho para o Gestor.

## Como funciona
- Link de anúncio (`MLB-123...`) → preço do anúncio (`/items/{id}/sale_price`, cai para `/items/{id}`).
- Link de catálogo (`/p/MLB...`) → preço de quem está ganhando a página (`/products/{id}`), ou o menor dos anúncios.
- Links curtos (`mercadolivre.com/sec/...`, `meli.la`) são abertos para achar o endereço de verdade.
- Preço = sem frete e sem cupom. Shopee/AliExpress/Amazon ficam "preço manual".
- Testes sem internet: `node tools/testes/teste_precos_robo.mjs` (robô) e `tools/testes/teste_precos.js` (tela, Supabase falso).
