// Программная графика тестов не умеет KHR_parallel_shader_compile, а у людей он есть почти всегда.
// Изображаем его, чтобы проверялся тот же путь, что на настоящей видеокарте: «собралось» — только через 200 мс после команды.
module.exports = () => { const P = WebGL2RenderingContext.prototype, X = P.getExtension, G = P.getProgramParameter, L = P.linkProgram, at = new WeakMap();
  P.getExtension = function(n){ return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1 } : X.call(this, n); };
  P.linkProgram = function(p){ at.set(p, performance.now()); return L.call(this, p); };
  P.getProgramParameter = function(p, q){ return q === 0x91B1 ? performance.now() - (at.get(p) || 0) > 200 : G.call(this, p, q); }; };
