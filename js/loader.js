// Carregador de módulos do Somar.
// Os arquivos usam scripts comuns (não ES modules) para o app abrir com dois
// cliques no index.html (file://), sem servidor. Cada arquivo chama
// Somar.define(nome, fábrica); a fábrica roda na primeira vez que alguém pede
// o módulo com require(nome), então a ordem dos <script> não importa.
(function () {
  const factories = {};
  const cache = {};
  function require(name) {
    if (name in cache) return cache[name];
    const factory = factories[name];
    if (!factory) throw new Error('Módulo não encontrado: ' + name);
    cache[name] = {};
    cache[name] = factory(require);
    return cache[name];
  }
  window.Somar = {
    define(name, factory) { factories[name] = factory; },
    require,
  };
}());
