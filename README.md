# Gestor PrintAR 3D

Sistema de gestão da PrintAR 3D (orçamentos, pedidos, produção, estoque e financeiro).

Os dados ficam no navegador e na nuvem com login — este repositório guarda apenas o código do app.

## Instalar
Abra https://andre2090luiz-afk.github.io/gestor/ no Chrome e clique em **Instalar o app** (no menu do app ou no ícone da barra de endereço). No celular: menu do Chrome → **Adicionar à tela inicial**.

Versão atual: **5.30** — preço automático no "Onde comprar" (os links do Mercado Livre são conferidos sozinhos todo dia às 6h, com ▼/▲ desde a última vez, botão "Conferir agora" e aviso no Assistente quando o preço baixa; robô na nuvem em `nuvem/`) + PIX com o valor dentro do QR (total, sinal 50%, outro valor ou sem valor) + Arquivos de impressão em cada projeto (G-code, .3mf, .stl na nuvem ou link do Drive) + desgaste dos equipamentos contado só a partir da compra e por 36 meses + estorno de produção não devolve ao estoque mais do que saiu + botão Ler G-code também na Impressão avulsa (peça única e cada parte) + na calculadora (peça única e cada parte) + leitura do G-code do fatiador no Projeto (gramas exatos de cada cor, descarte da troca de cor, tempo e impressora; um G-code por parte nos projetos em partes) + aba Receitas de impressão (o que mudar no fatiador para cada tipo de peça, com valores de fábrica da Kobra X, receitas prontas e leitura de .3mf do Anycubic Slicer Next) + Gestor mais leve e rápido (animações feitas pela placa de vídeo, fotos preparadas uma vez só, tela Projetos mais rápida; visual igual) + mascote robô no Assistente PrintAR + orçamentos em lista com miniaturas dos produtos e detalhes que abrem logo abaixo da linha (itens + linha do tempo) + logo "A" girando no Assistente PrintAR (tela Comando) + estoque de produtos com cards "Floating Product" (EC4) e janela de detalhes que abre perto do produto (EJ2.2) + brilho que percorre a borda ao abrir as janelas + catálogo de Projetos com cards "Ficha lateral" (foto à esquerda, números à direita) e janela do projeto nova (etapas de impressão em sequência, modelo J2.2) + carretel 3D também na tela Comando + cards de materiais e embalagens com ilustração (modelo A2) + carretel 3D nos cards de filamento (Estoque de Material) + relatórios novos (para onde foi o dinheiro, previsão do mês, evolução mês a mês, canais de venda) + permissões por pessoa (Configurações > Usuários e acesso: áreas do menu, ver faturamento/lucro, excluir) + código dividido em partes (pasta `app/`, com testes automáticos) + "Onde comprar" para filamentos, materiais e embalagens acabando (links salvos com a bolinha da loja e pesquisa no Google Shopping) + Assistente maior, um aviso por vez.

## Como montar
O código fica em `app/src`. Para gerar o `index.html`: `cd app && npm run montar` e copie `app/dist/index.html` para a raiz. Testes: veja `tools/testes/LEIA-ME.md`. A pasta `fonte/` é a versão 5.9 antiga (arquivo único), guardada só como histórico.

## Voltar para a versão anterior
A versão anterior (5.28) fica em `versao-anterior/index.html` (abre em https://andre2090luiz-afk.github.io/gestor/versao-anterior/ com os mesmos dados).
