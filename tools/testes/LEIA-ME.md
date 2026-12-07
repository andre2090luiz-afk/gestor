# Testes automáticos do Gestor

Conferem sozinhos, num navegador sem tela, se a versão de teste funciona antes de publicar:
abrir o app, importar um backup, abrir todas as abas, a Caixa de aprovações (aprovar, ajustar, recusar, histórico)
e se a versão de teste só grava dados próprios (prefixo `teste-`) e nunca chama a nuvem real.

    node tools/build_teste.js /tmp/gestor-teste-build
    PUPPETEER=<pasta>/node_modules/puppeteer-core CHROME=<caminho do Chrome> \
      node tools/testes/teste_navegador.js /tmp/gestor-teste-build <backup.json>

Sem acesso ao cdnjs, defina REACT_DIR com uma pasta node_modules que tenha react e react-dom 18.
O resultado termina com "X passaram, Y falharam". Só publicar com 0 falhas.
