const assert = require('node:assert/strict');
function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim()); }
function parsePrice(value) { return Number(String(value).replace(/R\$\s?/g, '').replace(/\./g, '').replace(',', '.').replace(/\/dia.*/i, '').trim()); }
function total(items) { return items.reduce((sum, item) => sum + Number(item.precoDia) * Number(item.dias || 1), 0); }
function rentalDays(start, end) { return Math.ceil((new Date(`${end}T12:00:00`) - new Date(`${start}T12:00:00`)) / 86400000); }
assert.equal(isValidEmail('cliente@streetcar.com'), true);
assert.equal(isValidEmail('cliente'), false);
assert.equal(parsePrice('R$ 180,00 /dia'), 180);
assert.equal(total([{ precoDia: 180, dias: 2 }, { precoDia: 120, dias: 1 }]), 480);
assert.equal(rentalDays('2026-11-27', '2026-11-30'), 3);
console.log('UNIT: 5/5 testes passaram.');
