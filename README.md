# Somar

PWA de finanças pessoais feito em HTML, CSS e JavaScript puro, com dados salvos no `localStorage` do navegador. Funciona offline e pode ser instalado no Android e no iPhone.

## Fase 1 (esta versão)

- **Perfis:** Kaique (tema preto e roxo) e Débora (tema roxo e branco), escolhidos ao abrir, sem senha. Cada um pode ver e editar os dados do outro.
- **Dashboard:** saldo, receitas e despesas do mês, contas, gastos por categoria e últimas transações. Mostra os dois perfis somados por padrão, com filtro por perfil.
- **Transações:** receitas, despesas e transferências (inclusive entre contas de perfis diferentes), com tags, status pago/pendente, filtros e busca.
- **Contas:** corrente, poupança, carteira e investimento. Cada conta pertence a um perfil.
- **Categorias:** lista padrão editável, com subcategorias, ícones, cores e tags compartilhadas.
- **Backup:** exportar e importar um arquivo JSON em Ajustes.

Com `localStorage`, cada aparelho só vê os dados lançados nele. A sincronização entre os dois aparelhos chega com o banco PostgreSQL.

## Rodar localmente

Não há etapa de build. Basta abrir o `index.html` com dois cliques: o app roda direto do arquivo (`file://`), com os dados no `localStorage` do navegador.

Abrindo pelo arquivo, o app não instala nem usa o service worker. Para testar a instalação e o modo offline, sirva a pasta por HTTPS (ou por `http://localhost`):

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Os dados de `file://` e de `http://localhost` ficam separados, porque o navegador os trata como sites diferentes.

## Publicar no Cloudflare Pages

1. Em dash.cloudflare.com, abra **Workers & Pages → Create → Pages → Connect to Git** e escolha o repositório `Somar`.
2. Branch de produção: `main`. Framework preset: **None**. Build command: vazio. Build output directory: `/`.
3. Salve e publique. Cada merge no `main` gera uma nova publicação automaticamente.

O arquivo `_headers` evita que o navegador guarde em cache o `sw.js`, o `index.html` e o manifest.

**Ao publicar mudanças:** aumente `VERSION` em `sw.js` (por exemplo `somar-v2`) para que os aparelhos baixem a versão nova e mostrem "Atualização disponível".

## Estrutura

```
index.html, manifest.webmanifest, sw.js, _headers
assets/icons/     ícones do app
css/              tokens (temas), base e componentes
js/loader.js      carregador de módulos (Somar.define / require)
js/app.js         inicialização, rotas e service worker
js/router.js      navegação por hash (#/dashboard)
js/store/         db.js (localStorage), migrations.js, seed.js
js/models/        profiles, accounts, categories, tags, transactions
js/views/         uma tela por arquivo
js/components/    folha inferior, avisos, seletores
js/utils/         moeda, datas, ids, DOM
```

Cada arquivo em `js/` chama `Somar.define('pasta/nome', function (require) { ... })` e pega o que precisa com `require('pasta/nome')`. Ao criar um arquivo novo, adicione um `<script>` para ele no `index.html` e inclua-o na lista `ASSETS` do `sw.js`.

## Modelo de dados

Cada tabela fica numa chave `somar:<tabela>` como um array de registros, já no formato das futuras tabelas do PostgreSQL:

- `id` em UUID, `created_at` / `updated_at` / `deleted_at` em ISO 8601 (exclusão lógica).
- Valores em centavos (inteiros) e datas de transação em `YYYY-MM-DD`.
- Tabelas: `profiles`, `accounts`, `categories` (subcategoria = `parent_id`), `tags`, `transactions`, `transaction_tags`.
- Uma transferência são dois registros em `transactions` com o mesmo `transfer_id` e `direction` `out` / `in`.
- O saldo das contas é sempre calculado (saldo inicial + transações pagas), nunca guardado.
- `somar:meta` guarda a versão do esquema e o perfil ativo deste aparelho.

## Próximas fases

Cartões, Orçamento, Objetivos, Relatórios e migração para PostgreSQL.
