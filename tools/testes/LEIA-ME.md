# Testes automáticos do Gestor

Um robô abre o Gestor num navegador sem tela e confere, sozinho, se está tudo funcionando.
Ele roda sempre na **versão de teste** (dados separados com o prefixo `teste-` e nuvem desligada),
então nunca mexe no Gestor oficial nem nos dados reais.

O que ele confere:
1. o app abre sem erro;
2. os dados fictícios de demonstração (`tools/v5_pendente/demo_seed.js`) carregam e continuam depois de recarregar;
3. todas as 14 abas do menu abrem sem erro;
4. o que aparece na tela bate com os dados (clientes, pedido mais recente, orçamento mais recente);
5. opcional: importar um backup de verdade e conferir as contagens (o backup fica só no computador, nunca no repositório);
6. a versão de teste só grava dados próprios e nunca chama a nuvem real.

Como rodar:

    node tools/build_teste.js /tmp/gestor-teste-build
    node tools/testes/teste_navegador.js /tmp/gestor-teste-build [backup.json]

Precisa do Playwright (`npm i playwright`). Sem acesso aos CDNs, defina `LIBS_DIR` com uma pasta
`node_modules` que tenha react@18, react-dom@18 e @supabase/supabase-js@2.
O resultado termina com "X passaram, Y falharam". Só publicar com 0 falhas.

Teste da aba Receitas de impressão (v5.24): `node tools/testes/teste_receitas.js /tmp/gestor-teste-build [arquivo.3mf]` (com `CEL=1` testa no celular). O catálogo do fatiador é gerado por `app/tools/gerar-catalogo-fatiador.py`.

Teste do PIX com valor e dos Arquivos de impressão (v5.29): `node tools/testes/teste_arquivos_pix.js app/dist/index.html <multicor.gcode>` (Supabase falso, `CEL=1` no celular).

Teste da leitura de G-code no Projeto (v5.25): `node tools/testes/teste_gcode.js /tmp/gestor-teste-build <multicor.gcode> <parte_m82.gcode>` (com `CEL=1` testa no celular). Os dois G-code de teste são gerados por `tools/testes/gcode_teste.py`.

Teste do escritório 3D da tela Comando (v5.39): `node tools/testes/teste_escritorio.js /tmp/gestor-teste-build [pasta-dos-prints]` (computador, celular e aparelho sem 3D ao mesmo tempo; o `LIBS_DIR` também precisa de three@0.128).
