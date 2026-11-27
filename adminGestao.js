import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { formatCurrency } from './utils/format';

export default function AdminGestao({ mudarTela, usuarios = [], reservas = [], atualizarCliente, inativarCliente, cancelarReserva }) {
  const alterarAtivo = (user) => {
    const next = !user.ativo;
    const action = next ? 'reativar' : 'inativar';
    Alert.alert(`${action} cliente`, `Deseja ${action} ${user.nome}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Confirmar', onPress: async () => { try { if (next) await atualizarCliente(user.id, { ativo: true }); else await inativarCliente(user.id); } catch (error) { Alert.alert('Erro', error.message); } } },
    ]);
  };
  const confirmarCancelamento = (reservation) => Alert.alert('Cancelar reserva', `Deseja cancelar a reserva #${reservation.id}?`, [
    { text: 'Voltar', style: 'cancel' },
    { text: 'Cancelar reserva', style: 'destructive', onPress: async () => { try { await cancelarReserva(reservation.id); } catch (error) { Alert.alert('Erro', error.message); } } },
  ]);

  return <ScrollView contentContainerStyle={styles.container}>
    <Pressable onPress={() => mudarTela('admin')}><Text style={styles.back}>‹ Voltar à administração</Text></Pressable>
    <Text style={styles.title}>Clientes e reservas</Text>
    <Text style={styles.section}>Clientes cadastrados ({usuarios.length})</Text>
    {usuarios.length === 0 ? <Text style={styles.empty}>Nenhum cliente retornado pela API.</Text> : usuarios.map((user) => <View key={String(user.id)} style={styles.card}>
      <Text style={styles.name}>{user.nome}</Text><Text style={styles.detail}>{user.email}</Text><Text style={styles.detail}>{user.telefone || 'Telefone não informado'}</Text>
      <View style={styles.row}><Text style={[styles.role, user.ativo === false && styles.inactive]}>{user.ativo === false ? 'INATIVO' : (user.role || user.perfil || 'CLIENTE')}</Text><Pressable onPress={() => alterarAtivo(user)}><Text style={styles.action}>{user.ativo === false ? 'Reativar' : 'Inativar'}</Text></Pressable></View>
    </View>)}
    <Text style={styles.section}>Reservas e locações ({reservas.length})</Text>
    {reservas.length === 0 ? <Text style={styles.empty}>Nenhuma reserva cadastrada.</Text> : reservas.map((reservation) => <View key={String(reservation.id)} style={styles.card}>
      <View style={styles.row}><Text style={styles.name}>Reserva #{reservation.id}</Text><Text style={styles.status}>{reservation.status === 'ALUGADO' ? 'ALUGADO' : reservation.status === 'RESERVADO' ? 'RESERVADO' : (reservation.status || 'PENDENTE')}</Text></View>
      <Text style={styles.detail}>Cliente: {reservation.usuarioNome || reservation.usuarioEmail || reservation.usuarioId || '—'}</Text>
      <Text style={styles.detail}>Veículos: {(reservation.items || []).map((item) => item.nome).join(', ') || '—'}</Text>
      <Text style={styles.price}>{formatCurrency(reservation.total || 0)}</Text>
      {!['ALUGADO', 'APROVADO', 'PAGO', 'CONFIRMADA', 'CANCELADA', 'CANCELADO'].includes(String(reservation.status).toUpperCase()) && <Pressable onPress={() => confirmarCancelamento(reservation)}><Text style={styles.actionDanger}>Cancelar reserva</Text></Pressable>}
    </View>)}
  </ScrollView>;
}
const styles = StyleSheet.create({ container: { flexGrow: 1, width: '100%', backgroundColor: '#16181f', padding: 20, paddingTop: 45, paddingBottom: 32 }, back: { color: '#ff5500', fontWeight: 'bold', marginBottom: 18 }, title: { color: '#fff', fontWeight: 'bold', fontSize: 22, marginBottom: 20 }, section: { color: '#ff8b57', fontWeight: 'bold', fontSize: 15, marginTop: 10, marginBottom: 10 }, card: { backgroundColor: '#21232d', padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#2d313d', marginBottom: 9 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, name: { color: '#fff', fontWeight: 'bold' }, detail: { color: '#969ba7', fontSize: 11, marginTop: 5 }, role: { color: '#ff8b57', fontSize: 10, marginTop: 8, fontWeight: 'bold' }, inactive: { color: '#f87171' }, status: { color: '#ff8b57', fontWeight: 'bold', fontSize: 10 }, price: { color: '#ff5500', fontWeight: 'bold', marginTop: 7 }, action: { color: '#ff8b57', fontSize: 11, fontWeight: 'bold', paddingVertical: 8 }, actionDanger: { color: '#f87171', fontWeight: 'bold', fontSize: 11, marginTop: 10 }, empty: { color: '#888', marginBottom: 12, fontSize: 12 } });
