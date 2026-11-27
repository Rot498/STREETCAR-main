import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { formatCurrency } from './utils/format';

const STATUS = {
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  RESERVADO: 'Carro reservado',
  ALUGADO: 'Carro alugado • Pagamento confirmado',
  PENDENTE: 'Pendente',
  APROVADO: 'Pagamento aprovado • Locação confirmada',
  PAGO: 'Pago',
  RECUSADO: 'Pagamento recusado',
  REJEITADO: 'Pagamento recusado',
  CANCELADO: 'Cancelado',
  CANCELADA: 'Cancelada',
  CONFIRMADA: 'Confirmada',
  PAGAMENTO_APROVADO_APOS_CANCELAMENTO: 'Pagamento aprovado após cancelamento',
};
const normalizeStatus = (value) => String(value || 'AGUARDANDO_PAGAMENTO').toUpperCase();
const statusLabel = (value) => STATUS[normalizeStatus(value)] || value || 'Aguardando pagamento';
const canCancel = (value) => ['RESERVADO', 'AGUARDANDO_PAGAMENTO', 'PENDENTE', 'RECUSADO', 'REJEITADO'].includes(normalizeStatus(value));
const isPaid = (value) => ['ALUGADO', 'APROVADO', 'PAGO', 'CONFIRMADA'].includes(normalizeStatus(value));
const isReserved = (value) => normalizeStatus(value) === 'RESERVADO';
const isCanceled = (value) => ['CANCELADO', 'CANCELADA', 'PAGAMENTO_APROVADO_APOS_CANCELAMENTO'].includes(normalizeStatus(value));

const FILTERS = [
  { id: 'TODAS', label: 'Todas' },
  { id: 'RESERVADAS', label: 'Reservadas' },
  { id: 'ALUGADAS', label: 'Alugadas' },
  { id: 'PENDENTES', label: 'Pendentes' },
  { id: 'CANCELADAS', label: 'Canceladas' },
];

function filterReservation(item, filter) {
  const status = normalizeStatus(item.status);
  if (filter === 'RESERVADAS') return isReserved(status);
  if (filter === 'ALUGADAS') return isPaid(status);
  if (filter === 'PENDENTES') return ['AGUARDANDO_PAGAMENTO', 'PENDENTE', 'RECUSADO', 'REJEITADO'].includes(status);
  if (filter === 'CANCELADAS') return isCanceled(status) || ['RECUSADO', 'REJEITADO', 'PAGAMENTO_APROVADO_APOS_CANCELAMENTO'].includes(status);
  return true;
}

export default function MeusPedidos({ mudarTela, pedidos = [], carregando = false, erro = '', atualizar, cancelarReserva }) {
  const [cancelandoId, setCancelandoId] = useState(null);
  const [atualizandoManual, setAtualizandoManual] = useState(false);
  const [filtro, setFiltro] = useState('TODAS');

  const counts = useMemo(() => ({
    total: pedidos.length,
    reservadas: pedidos.filter((item) => isReserved(item.status)).length,
    alugadas: pedidos.filter((item) => isPaid(item.status)).length,
    pendentes: pedidos.filter((item) => ['AGUARDANDO_PAGAMENTO', 'PENDENTE'].includes(normalizeStatus(item.status))).length,
    canceladas: pedidos.filter((item) => isCanceled(item.status)).length,
  }), [pedidos]);

  const filteredOrders = useMemo(() => pedidos.filter((item) => filterReservation(item, filtro)), [pedidos, filtro]);

  const refresh = useCallback(async () => {
    if (!atualizar) return;
    setAtualizandoManual(true);
    try { await atualizar(); }
    catch (error) { Alert.alert('Não foi possível atualizar', error.message || 'Tente novamente.'); }
    finally { setAtualizandoManual(false); }
  }, [atualizar]);

  const confirmarCancelamento = (item) => {
    Alert.alert(
      'Cancelar reserva',
      `Deseja realmente cancelar a reserva #${item.id}? O veículo será liberado para outras datas. Se já abriu o Checkout do Mercado Pago, feche-o e não conclua o pagamento.`,
      [
        { text: 'Manter reserva', style: 'cancel' },
        { text: 'Sim, cancelar', style: 'destructive', onPress: async () => {
          try {
            setCancelandoId(String(item.id));
            await cancelarReserva(item.id);
            Alert.alert('Reserva cancelada', 'O status foi atualizado. Consulte a lista para confirmar.');
          } catch (error) {
            Alert.alert('Não foi possível cancelar', error.message || 'Tente novamente.');
          } finally { setCancelandoId(null); }
        } },
      ],
    );
  };

  const renderItem = ({ item }) => {
    const status = normalizeStatus(item.status);
    const paid = isPaid(status);
    const reserved = isReserved(status);
    const canceled = isCanceled(status) || ['RECUSADO', 'REJEITADO', 'PAGAMENTO_APROVADO_APOS_CANCELAMENTO'].includes(status);
    const vehicles = Array.isArray(item.items) ? item.items : [];
    const date = item.data || (item.createdAt ? String(item.createdAt).slice(0, 10) : 'Data não informada');
    return (
      <View style={styles.card}>
        <View style={[styles.cardAccent, paid ? styles.accentGreen : canceled ? styles.accentRed : styles.accentOrange]} />
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <View style={styles.idGroup}>
              <Text style={styles.kind}>{item.tipo || (paid ? 'LOCAÇÃO' : 'RESERVA')}</Text>
              <Text style={styles.id}>Reserva #{item.id}</Text>
              <Text style={styles.date}>Solicitada em {date}</Text>
            </View>
            <View style={[styles.statusPill, paid ? styles.statusPaid : canceled ? styles.statusCanceled : reserved ? styles.statusReserved : styles.statusPending]}>
              <View style={[styles.statusDot, paid ? styles.dotGreen : canceled ? styles.dotRed : styles.dotOrange]} />
              <Text style={[styles.statusText, paid ? styles.statusTextPaid : canceled ? styles.statusTextCanceled : reserved ? styles.statusTextReserved : styles.statusTextPending]}>{item.demonstracao && paid ? 'Carro alugado • demonstração' : statusLabel(item.status)}</Text>
            </View>
          </View>

          <View style={styles.vehiclesHeader}><Text style={styles.sectionLabel}>VEÍCULOS</Text><Text style={styles.vehicleCount}>{vehicles.length} {vehicles.length === 1 ? 'item' : 'itens'}</Text></View>
          {vehicles.length ? vehicles.map((vehicle, index) => (
            <View key={`${vehicle.vehicleId || vehicle.id || 'veiculo'}-${index}`} style={styles.vehicleRow}>
              <View style={styles.vehicleIcon}><Text style={styles.vehicleIconText}>CAR</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.vehicle}>{vehicle.nome || `Veículo ${vehicle.vehicleId || vehicle.id || ''}`}</Text>
                <Text style={styles.period}>{vehicle.dataInicio || '—'} → {vehicle.dataFim || '—'}</Text>
                <Text style={styles.days}>{vehicle.dias || 1} diária(s)</Text>
                <Text style={[styles.vehicleStatus, (vehicle.statusVeiculo || item.statusVeiculo) === 'ALUGADO' ? styles.vehicleStatusRented : (vehicle.statusVeiculo || item.statusVeiculo) === 'RESERVADO' ? styles.vehicleStatusReserved : null]}>STATUS DO CARRO: {vehicle.statusVeiculo || item.statusVeiculo || (paid ? 'ALUGADO' : reserved ? 'RESERVADO' : status)}</Text>
              </View>
              <Text style={styles.itemPrice}>{formatCurrency(Number(vehicle.precoDia || 0) * Number(vehicle.dias || 1))}</Text>
            </View>
          )) : <Text style={styles.noVehicles}>Detalhes dos veículos não disponíveis.</Text>}

          <View style={styles.totalRow}>
            <View><Text style={styles.totalCaption}>VALOR TOTAL</Text><Text style={styles.total}>{formatCurrency(item.total)}</Text></View>
            <Text style={styles.reference}>STREETCAR • #{item.id}</Text>
          </View>

          {canCancel(item.status) ? (
            <Pressable disabled={cancelandoId === String(item.id)} style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed, cancelandoId === String(item.id) && styles.disabled]} onPress={() => confirmarCancelamento(item)}>
              {cancelandoId === String(item.id) ? <ActivityIndicator color="#ffb1b1" /> : <><Text style={styles.cancelIcon}>×</Text><Text style={styles.cancelText}>Cancelar reserva</Text></>}
            </Pressable>
          ) : (
            <View style={styles.noCancelRow}>
              <Text style={styles.noCancelText}>{paid ? (item.demonstracao ? 'O status ALUGADO foi simulado para apresentação. Nenhuma cobrança foi realizada.' : 'Veículo alugado e pagamento aprovado. Para solicitar cancelamento da locação, fale com o atendimento.') : canceled ? 'Esta reserva não está mais ativa.' : 'Aguarde a atualização do pagamento ou entre em contato com o atendimento.'}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const listHeader = (
    <View>
      <View style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroEyebrow}>SUA GARAGEM, SEU CONTROLE</Text>
          <Text style={styles.heroTitle}>Minhas reservas</Text>
          <Text style={styles.heroSubtitle}>Acompanhe suas locações e gerencie suas reservas.</Text>
        </View>
        <Pressable onPress={refresh} disabled={carregando || atualizandoManual} style={styles.refreshButton}>
          {atualizandoManual ? <ActivityIndicator color="#ff8b57" size="small" /> : <Text style={styles.refreshIcon}>↻</Text>}
        </Pressable>
      </View>
      <View style={styles.metrics}>
        <View style={styles.metricBox}><Text style={styles.metricValue}>{counts.total}</Text><Text style={styles.metricLabel}>TOTAL</Text></View>
        <View style={styles.metricDivider} />
        <View style={styles.metricBox}><Text style={[styles.metricValue, { color: '#8bd5e5' }]}>{counts.reservadas}</Text><Text style={styles.metricLabel}>RESERVADOS</Text></View>
        <View style={styles.metricDivider} />
        <View style={styles.metricBox}><Text style={[styles.metricValue, { color: '#70d99b' }]}>{counts.alugadas}</Text><Text style={styles.metricLabel}>ALUGADOS</Text></View>
      </View>
      <View style={styles.filterHeader}><Text style={styles.filterTitle}>Histórico</Text><Text style={styles.filterHint}>Filtrar por situação</Text></View>
      <View style={styles.filters}>
        {FILTERS.map((item) => (
          <Pressable key={item.id} onPress={() => setFiltro(item.id)} style={[styles.filterChip, filtro === item.id && styles.filterChipSelected]}>
            <Text style={[styles.filterText, filtro === item.id && styles.filterTextSelected]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => mudarTela('home')}><Text style={styles.back}>‹ Início</Text></Pressable>
        <Pressable onPress={() => mudarTela('perfil')}><Text style={styles.profileLink}>Meu perfil</Text></Pressable>
      </View>
      {erro ? <View style={styles.errorBox}><Text style={styles.errorText}>{erro}</Text><Pressable onPress={refresh}><Text style={styles.retry}>Tentar novamente</Text></Pressable></View> : null}
      {carregando && pedidos.length === 0 ? (
        <View style={styles.loading}><ActivityIndicator color="#ff702b" size="large" /><Text style={styles.loadingText}>Carregando suas reservas...</Text></View>
      ) : (
        <FlatList
          style={styles.list}
          data={filteredOrders}
          keyExtractor={(item, index) => String(item.id ?? index)}
          renderItem={renderItem}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={atualizandoManual || (carregando && pedidos.length > 0)} onRefresh={refresh} tintColor="#ff702b" colors={['#ff702b']} />}
          ListEmptyComponent={(
            <View style={styles.emptyBox}>
              <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>▤</Text></View>
              <Text style={styles.emptyTitle}>{pedidos.length ? 'Nenhuma reserva neste filtro' : 'Você ainda não possui reservas'}</Text>
              <Text style={styles.emptyText}>{pedidos.length ? 'Selecione outra situação para visualizar suas reservas.' : 'Escolha um veículo, informe o período e acompanhe sua contratação por aqui.'}</Text>
              <Pressable style={styles.exploreButton} onPress={() => mudarTela('home')}><Text style={styles.exploreButtonText}>Explorar veículos</Text></Pressable>
            </View>
          )}
        />
      )}
      <View style={styles.bottomNav}>
        <Pressable onPress={() => mudarTela('home')}><Text style={styles.navText}>Início</Text></Pressable>
        <Pressable onPress={() => mudarTela('carrinho')}><Text style={styles.navText}>Carrinho</Text></Pressable>
        <Pressable onPress={() => mudarTela('pedidos')}><Text style={styles.navActive}>Reservas</Text></Pressable>
        <Pressable onPress={() => mudarTela('perfil')}><Text style={styles.navText}>Perfil</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, width: '100%', backgroundColor: '#11141c', paddingTop: 40 },
  topBar: { height: 26, paddingHorizontal: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { color: '#ff9a68', fontSize: 12, fontWeight: '900' },
  profileLink: { color: '#aab2c1', fontSize: 11, fontWeight: '800' },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingBottom: 95 },
  hero: { backgroundColor: '#1b202b', borderWidth: 1, borderColor: '#303949', borderRadius: 17, marginTop: 14, padding: 17, flexDirection: 'row', alignItems: 'center' },
  heroEyebrow: { color: '#ff9564', fontSize: 8, fontWeight: '900', letterSpacing: 1.4 },
  heroTitle: { color: '#fff', fontSize: 22, fontWeight: '900', marginTop: 5 },
  heroSubtitle: { color: '#939cab', fontSize: 10, lineHeight: 15, marginTop: 5, maxWidth: 245 },
  refreshButton: { width: 39, height: 39, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2b303d', borderWidth: 1, borderColor: '#414a5a' },
  refreshIcon: { color: '#ff9a68', fontSize: 24, fontWeight: '700', marginTop: -3 },
  metrics: { flexDirection: 'row', backgroundColor: '#1b202b', borderRadius: 14, borderWidth: 1, borderColor: '#303949', marginTop: 11, paddingVertical: 13, alignItems: 'center' },
  metricBox: { flex: 1, alignItems: 'center' },
  metricValue: { color: '#fff', fontSize: 20, fontWeight: '900' },
  metricLabel: { color: '#7f8999', fontSize: 8, fontWeight: '900', letterSpacing: 0.8, marginTop: 3 },
  metricDivider: { width: 1, height: 28, backgroundColor: '#343c4b' },
  filterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 21, marginBottom: 10 },
  filterTitle: { color: '#fff', fontSize: 15, fontWeight: '900' },
  filterHint: { color: '#788293', fontSize: 9, fontWeight: '700' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 13 },
  filterChip: { borderRadius: 18, borderWidth: 1, borderColor: '#343c4b', backgroundColor: '#1b202b', paddingHorizontal: 12, paddingVertical: 7 },
  filterChipSelected: { backgroundColor: '#4a2a20', borderColor: '#ff702b' },
  filterText: { color: '#a5adbb', fontSize: 9, fontWeight: '800' },
  filterTextSelected: { color: '#ffb18c' },
  card: { flexDirection: 'row', backgroundColor: '#1c202b', borderRadius: 15, overflow: 'hidden', borderWidth: 1, borderColor: '#303949', marginBottom: 12 },
  cardAccent: { width: 4 },
  accentGreen: { backgroundColor: '#42c77a' },
  accentRed: { backgroundColor: '#e56c6c' },
  accentOrange: { backgroundColor: '#ff702b' },
  cardContent: { flex: 1, padding: 14 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#303746' },
  idGroup: { flex: 1, paddingRight: 8 },
  kind: { color: '#ff9564', fontSize: 8, fontWeight: '900', letterSpacing: 1.1 },
  id: { color: '#fff', fontSize: 14, fontWeight: '900', marginTop: 3 },
  date: { color: '#838d9d', fontSize: 9, marginTop: 4 },
  statusPill: { flexDirection: 'row', alignItems: 'center', borderRadius: 15, paddingHorizontal: 8, paddingVertical: 6, maxWidth: '58%' },
  statusPending: { backgroundColor: '#47351f' },
  statusReserved: { backgroundColor: '#1e3944' },
  statusPaid: { backgroundColor: '#1d3e30' },
  statusCanceled: { backgroundColor: '#48292d' },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  dotOrange: { backgroundColor: '#ffbd68' },
  dotGreen: { backgroundColor: '#70d99b' },
  dotRed: { backgroundColor: '#ff8989' },
  statusText: { fontSize: 8, fontWeight: '900', flexShrink: 1 },
  statusTextPending: { color: '#ffd18d' },
  statusTextReserved: { color: '#9bdced' },
  statusTextPaid: { color: '#9be9b9' },
  statusTextCanceled: { color: '#ffaaaa' },
  vehiclesHeader: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, marginBottom: 5 },
  sectionLabel: { color: '#7f8999', fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  vehicleCount: { color: '#7f8999', fontSize: 8 },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#2a303d' },
  vehicleIcon: { width: 35, height: 35, borderRadius: 9, backgroundColor: '#292f3d', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  vehicleIconText: { color: '#ff9564', fontSize: 8, fontWeight: '900' },
  vehicle: { color: '#f1f3f7', fontSize: 11, fontWeight: '900' },
  period: { color: '#a3adbd', fontSize: 9, marginTop: 3 },
  days: { color: '#778293', fontSize: 8, marginTop: 2 },
  vehicleStatus: { color: '#9ba5b5', fontSize: 8, fontWeight: '900', marginTop: 4, letterSpacing: 0.3 },
  vehicleStatusReserved: { color: '#8bd5e5' },
  vehicleStatusRented: { color: '#80dda5' },
  itemPrice: { color: '#dce1e9', fontSize: 10, fontWeight: '800', marginLeft: 8 },
  noVehicles: { color: '#8993a3', fontSize: 10, paddingVertical: 7 },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, marginTop: 5 },
  totalCaption: { color: '#7f8999', fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  total: { color: '#ff702b', fontSize: 19, fontWeight: '900', marginTop: 2 },
  reference: { color: '#697486', fontSize: 8, fontWeight: '800' },
  cancelButton: { height: 39, borderRadius: 9, borderWidth: 1, borderColor: '#78424a', backgroundColor: '#3c252b', marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.6 },
  cancelIcon: { color: '#ffaaaa', fontWeight: '900', fontSize: 18, lineHeight: 20 },
  cancelText: { color: '#ffaaaa', fontSize: 10, fontWeight: '900' },
  noCancelRow: { marginTop: 11, borderRadius: 8, padding: 9, backgroundColor: '#252b36' },
  noCancelText: { color: '#9da7b6', fontSize: 9, lineHeight: 14 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#9ba4b2', fontSize: 11, marginTop: 11 },
  errorBox: { marginHorizontal: 16, marginTop: 10, backgroundColor: '#44272d', borderColor: '#78424a', borderWidth: 1, padding: 11, borderRadius: 9 },
  errorText: { color: '#ffc4c4', fontSize: 10, lineHeight: 15 },
  retry: { color: '#ffaaaa', fontSize: 10, fontWeight: '900', marginTop: 6 },
  emptyBox: { alignItems: 'center', paddingHorizontal: 24, paddingVertical: 35, backgroundColor: '#1b202b', borderWidth: 1, borderColor: '#303949', borderRadius: 14, marginTop: 4 },
  emptyIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#292f3d' },
  emptyIconText: { color: '#ff9564', fontSize: 22 },
  emptyTitle: { color: '#fff', fontSize: 13, fontWeight: '900', textAlign: 'center', marginTop: 12 },
  emptyText: { color: '#919bab', fontSize: 10, lineHeight: 16, textAlign: 'center', marginTop: 7 },
  exploreButton: { backgroundColor: '#ff5b16', borderRadius: 9, paddingVertical: 10, paddingHorizontal: 16, marginTop: 16 },
  exploreButtonText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  bottomNav: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#303746', backgroundColor: '#151923' },
  navText: { color: '#8d97a7', fontSize: 9, fontWeight: '800' },
  navActive: { color: '#ff9564', fontSize: 9, fontWeight: '900' },
});
