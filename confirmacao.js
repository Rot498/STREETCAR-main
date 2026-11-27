import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View, Pressable, Alert } from 'react-native';
import { formatCurrency } from './utils/format';

export default function Confirmacao({ mudarTela, pedido, atualizarStatus, abrirCheckout }) {
  const [checking, setChecking] = useState(false);
  const updaterRef = useRef(atualizarStatus);
  useEffect(() => { updaterRef.current = atualizarStatus; }, [atualizarStatus]);

  useEffect(() => {
    const reservationState = String(pedido?.status || '').toUpperCase();
    const terminalState = ['ALUGADO', 'APROVADO', 'PAGO', 'CONFIRMADA', 'RECUSADO', 'REJEITADO', 'CANCELADO', 'CANCELADA'].includes(reservationState);
    if (!pedido?.pagamentoId || pedido?.pagamentoDemo || pedido?.tipoContratacao === 'RESERVAR' || terminalState) return undefined;
    let active = true;
    let attempts = 0;
    const refreshStatus = () => {
      if (!active || attempts >= 18) return;
      attempts += 1;
      Promise.resolve(updaterRef.current?.(pedido)).catch(() => {});
    };
    const timer = setInterval(refreshStatus, 5000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshStatus();
    });
    refreshStatus();
    return () => { active = false; clearInterval(timer); subscription.remove(); };
  }, [pedido?.pagamentoId, pedido?.pagamentoDemo, pedido?.tipoContratacao, pedido?.status]);

  const reservationStatus = String(pedido?.status || '').toUpperCase();
  const paymentStatus = String(pedido?.statusPagamento || '').toUpperCase();
  const reservationOnly = pedido?.tipoContratacao === 'RESERVAR' || (reservationStatus === 'RESERVADO' && !pedido?.pagamentoId);
  const demo = pedido?.pagamentoDemo === true || paymentStatus === 'DEMONSTRACAO';
  const paid = ['ALUGADO', 'APROVADO', 'PAGO', 'CONFIRMADA'].includes(reservationStatus) || ['APPROVED'].includes(paymentStatus);
  const rejected = ['RECUSADO', 'REJEITADO', 'CANCELADO', 'CANCELADA', 'REJECTED', 'CANCELLED'].includes(reservationStatus) || ['REJECTED', 'CANCELLED'].includes(paymentStatus);

  const title = reservationOnly ? 'Veículo reservado com sucesso!' : demo ? 'Locação concluída • demonstração' : paid ? 'Pagamento aprovado!' : rejected ? 'Pagamento não aprovado' : 'Pagamento aguardando confirmação';
  const icon = reservationOnly ? 'R' : demo ? 'D' : paid ? '✓' : rejected ? '!' : '…';
  const statusText = reservationOnly ? 'CARRO RESERVADO' : demo ? 'ALUGADO • DEMONSTRAÇÃO' : paid ? 'ALUGADO' : rejected ? 'PAGAMENTO NÃO APROVADO' : 'AGUARDANDO PAGAMENTO';

  const refresh = async () => {
    if (!pedido?.pagamentoId || !atualizarStatus) return Alert.alert('Sem consulta de pagamento', 'Esta contratação não possui pagamento pendente para consultar.');
    setChecking(true);
    try { await atualizarStatus(pedido); }
    catch (e) { Alert.alert('Não foi possível consultar', e.message); }
    finally { setChecking(false); }
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.card}>
        <View style={[styles.icon, reservationOnly ? styles.reserved : demo ? styles.demo : paid ? styles.success : rejected ? styles.fail : styles.pending]}><Text style={styles.iconText}>{icon}</Text></View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.sub}>
          {reservationOnly
            ? 'Sua solicitação foi registrada sem pagamento. O veículo ficará identificado como RESERVADO para o período selecionado. Você pode cancelar a reserva na tela Minhas reservas.'
            : demo
              ? 'Os dados de Pix/cartão usados nesta etapa são fictícios. Nenhuma cobrança foi realizada; o status ALUGADO é apenas uma simulação acadêmica.'
              : paid
                ? 'O Mercado Pago confirmou a transação. O veículo foi atualizado para ALUGADO no cadastro da frota.'
                : rejected
                  ? 'O pagamento não foi aprovado. Você pode consultar suas reservas ou voltar para tentar novamente.'
                  : 'Sua contratação foi registrada. O veículo permanece RESERVADO enquanto o Mercado Pago não confirmar a aprovação.'}
        </Text>
        <View style={styles.details}>
          <Text style={styles.line}>Reserva <Text style={styles.value}>#{pedido?.id || '—'}</Text></Text>
          <Text style={styles.line}>Valor <Text style={styles.value}>{formatCurrency(pedido?.total || 0)}</Text></Text>
          <Text style={styles.line}>Modalidade <Text style={styles.value}>{reservationOnly ? 'Apenas reservar' : 'Alugar agora'}</Text></Text>
          <Text style={styles.line}>Forma <Text style={styles.value}>{reservationOnly ? 'Sem pagamento nesta etapa' : demo ? (pedido?.metodoPagamento === 'PIX' ? 'Pix demonstrativo' : pedido?.metodoPagamento === 'CREDIT_CARD' ? 'Cartão de crédito demonstrativo' : 'Cartão de débito demonstrativo') : 'Mercado Pago Checkout Pro'}</Text></Text>
          <Text style={styles.line}>Status do carro <Text style={styles.value}>{statusText}</Text></Text>
          {!reservationOnly && <Text style={styles.line}>Status do pagamento <Text style={styles.value}>{demo ? 'DEMONSTRAÇÃO • SEM COBRANÇA' : paymentStatus || reservationStatus.replaceAll('_', ' ')}</Text></Text>}
          {demo && <Text style={styles.reference}>Referência: {pedido?.referenciaDemonstracao || `STREETCAR-DEMO-${pedido?.id || ''}`}</Text>}
        </View>
        {!reservationOnly && !demo && !paid && pedido?.checkoutUrl && (
          <Pressable style={styles.secondary} onPress={() => abrirCheckout?.(pedido.checkoutUrl)}><Text style={styles.secondaryText}>Abrir checkout do Mercado Pago</Text></Pressable>
        )}
        {!reservationOnly && !demo && !paid && pedido?.pagamentoId && (
          <Pressable disabled={checking} style={styles.secondary} onPress={refresh}>{checking ? <ActivityIndicator color="#fff" /> : <Text style={styles.secondaryText}>Consultar status agora</Text>}</Pressable>
        )}
        {rejected && <Pressable style={styles.secondary} onPress={() => mudarTela('pagamento')}><Text style={styles.secondaryText}>Tentar novamente</Text></Pressable>}
        <Pressable style={styles.button} onPress={() => mudarTela('pedidos')}><Text style={styles.buttonText}>Ver minhas reservas</Text></Pressable>
        <Pressable style={styles.linkButton} onPress={() => mudarTela('home')}><Text style={styles.linkText}>Voltar para a home</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, width: '100%', backgroundColor: '#11141c', justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 390, backgroundColor: '#1c202b', padding: 23, borderRadius: 17, alignItems: 'center', borderWidth: 1, borderColor: '#303949' },
  icon: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  success: { backgroundColor: '#1b4d3e' }, reserved: { backgroundColor: '#1d414b' }, fail: { backgroundColor: '#5a2020' }, pending: { backgroundColor: '#57401c' }, demo: { backgroundColor: '#39415b' },
  iconText: { color: '#fff', fontSize: 22, fontWeight: '900' }, title: { fontSize: 19, fontWeight: '900', color: '#fff', textAlign: 'center' },
  sub: { fontSize: 11, color: '#aab2c0', marginVertical: 14, textAlign: 'center', lineHeight: 17 },
  details: { width: '100%', backgroundColor: '#11141c', borderRadius: 10, padding: 14, marginBottom: 16 },
  line: { color: '#8993a3', fontSize: 10, marginBottom: 8 }, value: { color: '#f4f6fa', fontWeight: '900' }, reference: { color: '#8d9dc2', fontSize: 9, marginTop: 4 },
  button: { width: '100%', minHeight: 45, backgroundColor: '#ff5b16', borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: '900', fontSize: 11 }, secondary: { width: '100%', minHeight: 42, backgroundColor: '#303949', borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginBottom: 8, paddingHorizontal: 10 },
  secondaryText: { color: '#fff', fontWeight: '800', fontSize: 10 }, linkButton: { padding: 13 }, linkText: { color: '#aab2c0', fontWeight: '800', fontSize: 10 },
});
