export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isStrongPassword(password) {
  return String(password || '').length >= 6;
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function validateRegistration({ nome, email, telefone, senha, confSenha }) {
  if (!String(nome || '').trim() || !normalizeEmail(email) || !String(telefone || '').trim() || !senha || !confSenha) {
    return 'Preencha todos os campos.';
  }
  if (!isValidEmail(email)) return 'Informe um e-mail válido.';
  if (!isStrongPassword(senha)) return 'A senha deve ter pelo menos 6 caracteres.';
  if (senha !== confSenha) return 'As senhas não coincidem.';
  return null;
}
