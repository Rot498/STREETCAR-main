export function parsePrice(value) {
  if (typeof value === 'number') return value;
  const normalized = String(value || '').replace(/R\$\s?/g, '').replace(/\./g, '').replace(',', '.').replace(/\/dia.*/i, '').trim();
  const number = Number(normalized);
  return Number.isFinite(number) ? number : 0;
}

export function formatCurrency(value) {
  return `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`;
}

export function formatDate(date = new Date()) {
  return new Intl.DateTimeFormat('pt-BR').format(new Date(date));
}
