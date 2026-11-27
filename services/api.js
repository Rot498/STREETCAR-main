import { Platform } from 'react-native';

// Defina EXPO_PUBLIC_API_URL no .env para aparelhos físicos, por exemplo:
// EXPO_PUBLIC_API_URL=http://192.168.0.10:8080/api
const configuredUrl = process.env.EXPO_PUBLIC_API_URL;
const defaultHost = Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';
export const API_BASE_URL = configuredUrl || `${defaultHost}/api`;

let authToken = null;
export function setAuthToken(token) { authToken = token || null; }
export function getAuthToken() { return authToken; }

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    throw new Error('Não foi possível conectar à API. Verifique se o backend Java está iniciado e se o endereço da API está correto.');
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || payload.detail || payload.error || `Erro HTTP ${response.status}.`);
  return payload;
}

export const api = {
  health: () => request('/health'),
  register: (user) => request('/auth/cadastro', { method: 'POST', body: JSON.stringify(user) }),
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getProfile: () => request('/usuarios/me'),
  updateProfile: (data) => request('/usuarios/me', { method: 'PUT', body: JSON.stringify(data) }),
  getVehicles: () => request('/veiculos'),
  createVehicle: (vehicle) => request('/veiculos', { method: 'POST', body: JSON.stringify(vehicle) }),
  updateVehicle: (id, vehicle) => request(`/veiculos/${id}`, { method: 'PUT', body: JSON.stringify(vehicle) }),
  deleteVehicle: (id) => request(`/veiculos/${id}`, { method: 'DELETE' }),
  getOrders: () => request('/reservas/minhas'),
  getReservation: (id) => request(`/reservas/${id}`),
  getRentals: () => request('/locacoes/minhas'),
  createReservation: (reservation) => request('/reservas', { method: 'POST', body: JSON.stringify(reservation) }),
  cancelReservation: (id) => request(`/reservas/${id}/cancelar`, { method: 'PATCH' }),
  createPaymentPreference: (payment) => request('/pagamentos/preferencia', { method: 'POST', body: JSON.stringify(payment) }),
  createDemoPayment: (payment) => request('/pagamentos/demonstracao', { method: 'POST', body: JSON.stringify(payment) }),
  getPaymentStatusForReservation: (reservationId, providerPaymentId) => {
    const query = providerPaymentId ? `?providerPaymentId=${encodeURIComponent(providerPaymentId)}` : '';
    return request(`/pagamentos/reserva/${reservationId}${query}`);
  },
  getPaymentStatus: (id, providerPaymentId) => {
    const query = providerPaymentId ? `?providerPaymentId=${encodeURIComponent(providerPaymentId)}` : '';
    return request(`/pagamentos/${id}${query}`);
  },
  getAdminOverview: () => request('/admin/resumo'),
  getAdminUsers: () => request('/usuarios'),
  updateAdminUser: (id, data) => request(`/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deactivateAdminUser: (id) => request(`/usuarios/${id}`, { method: 'DELETE' }),
  getAdminReservations: () => request('/reservas'),
  getExport: () => request('/admin/exportacao'),
};
