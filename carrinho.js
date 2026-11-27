import React from 'react';
import { StyleSheet, Text, View, Pressable, Image, ScrollView } from 'react-native';
import { formatCurrency } from './utils/format';

export default function Carrinho({ mudarTela, carrinho = [], alterarDias, removerDoCarrinho, finalizarPedido }) {
  const total = carrinho.reduce((sum, item) => sum + Number(item.precoDia) * Number(item.dias || 1), 0);
  const tipo = carrinho[0]?.tipoContratacao || 'ALUGAR';
  const apenasReserva = tipo === 'RESERVAR';
  return <ScrollView contentContainerStyle={styles.container}>
    <Pressable onPress={() => mudarTela('home')}><Text style={styles.title}>‹ Meu Carrinho</Text></Pressable>
    {carrinho.length === 0 ? <View style={styles.empty}><Text style={styles.emptyText}>Seu carrinho está vazio.</Text><Pressable style={styles.button} onPress={() => mudarTela('home')}><Text style={styles.buttonText}>Escolher veículo</Text></Pressable></View> : <>
      <View style={[styles.modeBox, apenasReserva ? styles.reserveMode : styles.rentMode]}>
        <Text style={styles.modeTitle}>{apenasReserva ? 'MODO: APENAS RESERVA' : 'MODO: ALUGAR AGORA'}</Text>
        <Text style={styles.modeText}>{apenasReserva ? 'Nenhum pagamento será solicitado agora. Ao confirmar, os veículos ficarão com status RESERVADO.' : 'Você seguirá para a escolha da forma de pagamento. Após a aprovação, os veículos ficarão com status ALUGADO.'}</Text>
      </View>
      {carrinho.map((item) => <View key={item.itemId || item.id} style={styles.card}>
        <Image source={{ uri: item.imagem }} style={styles.image} />
        <View style={styles.info}>
          <Text style={styles.name}>{item.nome}</Text><Text style={styles.sub}>{formatCurrency(item.precoDia)} /dia</Text>
          <Text style={styles.period}>Retirada: {item.dataInicio || 'A combinar'}</Text><Text style={styles.period}>Devolução: {item.dataFim || 'A combinar'}</Text>
          <View style={styles.days}><Pressable onPress={() => alterarDias(item.itemId || item.id, -1)} style={styles.qty}><Text style={styles.qtyText}>−</Text></Pressable><Text style={styles.dayText}>{item.dias} dia(s)</Text><Pressable onPress={() => alterarDias(item.itemId || item.id, 1)} style={styles.qty}><Text style={styles.qtyText}>+</Text></Pressable></View>
          <Text style={styles.itemTotal}>{formatCurrency(Number(item.precoDia) * Number(item.dias || 1))}</Text>
          <Pressable onPress={() => removerDoCarrinho(item.itemId || item.id)}><Text style={styles.remove}>Remover</Text></Pressable>
        </View>
      </View>)}
      <View style={styles.totalCard}><View style={styles.row}><Text style={styles.gray}>Veículos</Text><Text style={styles.white}>{carrinho.length}</Text></View><View style={styles.row}><Text style={styles.totalLabel}>Total estimado</Text><Text style={styles.total}>{formatCurrency(total)}</Text></View></View>
      <Pressable style={styles.button} onPress={() => finalizarPedido(total)}><Text style={styles.buttonText}>{apenasReserva ? 'Confirmar reserva' : 'Continuar para pagamento'}</Text></Pressable>
    </>}
  </ScrollView>;
}
const styles = StyleSheet.create({
  container: { flexGrow: 1, width: '100%', backgroundColor: '#16181f', padding: 20, paddingTop: 45, paddingBottom: 30 }, title: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 18 },
  modeBox: { padding: 12, borderRadius: 9, marginBottom: 13, borderWidth: 1 }, reserveMode: { backgroundColor: '#1e3035', borderColor: '#31636b' }, rentMode: { backgroundColor: '#33261f', borderColor: '#765036' },
  modeTitle: { color: '#fff', fontWeight: '900', fontSize: 10 }, modeText: { color: '#bdc6d3', fontSize: 10, lineHeight: 15, marginTop: 5 },
  card: { backgroundColor: '#21232d', borderRadius: 10, padding: 12, flexDirection: 'row', marginBottom: 12, borderWidth: 1, borderColor: '#2d313d' }, image: { width: 90, height: 70, borderRadius: 6, backgroundColor: '#333' }, info: { flex: 1, marginLeft: 12 },
  name: { color: '#fff', fontWeight: 'bold', fontSize: 14 }, sub: { color: '#ff8b57', fontSize: 11, marginTop: 2 }, period: { color: '#999', fontSize: 10, marginTop: 4 },
  days: { flexDirection: 'row', alignItems: 'center', marginTop: 8 }, qty: { width: 28, height: 28, borderRadius: 6, backgroundColor: '#2d313d', alignItems: 'center', justifyContent: 'center' }, qtyText: { color: '#fff', fontSize: 18 }, dayText: { color: '#fff', marginHorizontal: 10, fontSize: 12 },
  itemTotal: { color: '#ff5500', fontWeight: 'bold', marginTop: 6 }, remove: { color: '#dc2626', fontSize: 11, marginTop: 4 },
  totalCard: { backgroundColor: '#21232d', borderRadius: 10, padding: 15, marginVertical: 8, borderWidth: 1, borderColor: '#2d313d' }, row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }, gray: { color: '#888' }, white: { color: '#fff' }, totalLabel: { color: '#fff', fontWeight: 'bold' }, total: { color: '#ff5500', fontWeight: 'bold' },
  button: { backgroundColor: '#ff5500', minHeight: 45, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, buttonText: { color: '#fff', fontWeight: 'bold' }, empty: { alignItems: 'center', paddingTop: 60 }, emptyText: { color: '#aaa', marginBottom: 15 }
});
