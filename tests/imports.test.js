const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const ignored = new Set(['node_modules', '.expo', 'backend/target']);
const sourceExtensions = new Set(['.js', '.jsx']);

function collectSources(directory) {
  const result = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    const relative = path.relative(root, absolute).replace(/\\/g, '/');
    if ([...ignored].some((prefix) => relative === prefix || relative.startsWith(`${prefix}/`))) continue;
    if (entry.isDirectory()) result.push(...collectSources(absolute));
    else if (entry.isFile() && sourceExtensions.has(path.extname(entry.name))) result.push(absolute);
  }
  return result;
}

const sources = collectSources(root);
const missing = [];
const importPattern = /(?:\bfrom\s*|\bimport\s*)['"](\.{1,2}\/[^'"]+)['"]/g;

for (const source of sources) {
  const contents = fs.readFileSync(source, 'utf8');
  for (const match of contents.matchAll(importPattern)) {
    const target = path.resolve(path.dirname(source), match[1]);
    const candidates = [
      target,
      `${target}.js`,
      `${target}.jsx`,
      path.join(target, 'index.js'),
      path.join(target, 'index.jsx'),
    ];
    if (!candidates.some((candidate) => fs.existsSync(candidate))) {
      missing.push(`${path.relative(root, source)} -> ${match[1]}`);
    }
  }
}

assert.deepEqual(missing, [], `Imports locais não encontrados:\n${missing.join('\n')}`);
for (const screen of [
  'login.js', 'cadastro.js', 'homeCliente.js', 'detalhesProdutos.js',
  'carrinho.js', 'pagamento.js', 'confirmacao.js', 'meusPedidos.js',
  'perfil.js', 'adminVeiculos.js', 'adminGestao.js', 'dashboardScreen.js',
]) {
  assert.ok(fs.existsSync(path.join(root, screen)), `Tela ausente: ${screen}`);
}

JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
console.log(`IMPORTS/APP: ${sources.length} arquivos JS verificados; todos os imports locais e telas principais encontrados.`);
