# Gestor PrintAR 3D em partes (etapa 2)

Aqui o Gestor está dividido em arquivos menores. Para quem usa, nada muda: o resultado final
continua sendo **um único `index.html`**, igual ao de sempre, no mesmo endereço e com os mesmos dados.

Enquanto a troca oficial não for aprovada pelo André, o Gestor oficial continua sendo
`fonte/Gestor_PrintAR_3D.html` → `index.html` na raiz. Esta pasta só gera a cópia de teste.

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `src/App.jsx` | o "cérebro": dados, salvar na nuvem, regras, menu |
| `src/telas/` | uma tela por arquivo: `pedidos.jsx`, `orcamentos.jsx`, `estoque-material.jsx`, `financeiro.jsx`... |
| `src/ui/` | peças visuais usadas em várias telas (botões, janelas, gráficos) |
| `src/base/` | funções de apoio (ordenar tabelas, nuvem, PIX, cores, calculadora, histórico) |
| `src/estilos/` | o visual (CSS), em partes, na mesma ordem de antes |
| `src/contexto.jsx` | como o App entrega dados e funções para as telas (`useApp()`) |
| `pagina.html` | o esqueleto da página (abertura, ícones, bibliotecas) |
| `tools/montar.js` | a montadora: junta tudo num `dist/index.html` |
| `tools/dividir.js` | o script que fez a divisão a partir da v5.9 (usado uma vez, guardado como registro) |

## Como montar e testar

    cd app
    npm install
    npm run montar      # gera dist/index.html
    npm run teste       # monta, gera a versão de teste e roda o robô de testes

Cada tela começa com uma linha `const { ... } = useApp();` que lista exatamente o que ela usa do App.
