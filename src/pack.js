// v223: скрипт сайта — отдельным файлом: без отступов и пояснений (имена не меняются), сжат brotli заранее.
//   node pack.js вход.js выход.js
const fs = require('fs'), z = require('zlib'), [,, src, out] = process.argv, C = z.constants;
let s = fs.readFileSync(src, 'utf8');
try { s = require('esbuild').transformSync(s, { minifyWhitespace: true, charset: 'utf8', legalComments: 'none', target: 'es2022' }).code; }
catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; console.error('pack: esbuild не установлен (npm i), скрипт не ужат'); }
const b = Buffer.from(s), r = z.brotliCompressSync(b, { params: { [C.BROTLI_PARAM_QUALITY]: 11, [C.BROTLI_PARAM_LGWIN]: 24, [C.BROTLI_PARAM_SIZE_HINT]: b.length } });
fs.writeFileSync(out, r); console.log(b.length, r.length);
