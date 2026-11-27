import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { formatCurrency } from './utils/format';

const METHODS = [
  { id: 'PIX', title: 'Pix', subtitle: 'QR Code ilustrativo para demonstração, sem transferência real.', badge: 'RÁPIDO', icon: '▦' },
  { id: 'CREDIT_CARD', title: 'Cartão de crédito', subtitle: 'Formulário demonstrativo. Não informe dados reais.', badge: '', icon: '▣' },
  { id: 'DEBIT_CARD', title: 'Cartão de débito', subtitle: 'Formulário demonstrativo. Não informe dados reais.', badge: '', icon: '▤' },
  { id: 'CHECKOUT', title: 'Mercado Pago', subtitle: 'Checkout Pro oficial, com pagamento processado no ambiente do Mercado Pago.', badge: 'CHECKOUT PRO', icon: 'M' },
];

function finderCell(row, col, originRow, originCol) {
  const y = row - originRow;
  const x = col - originCol;
  if (x < 0 || x > 6 || y < 0 || y > 6) return null;
  return x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4);
}

// QR propositalmente decorativo: não segue o padrão de cobrança Pix e não pode ser pago.
function FakeQrCode({ seed }) {
  const matrix = useMemo(() => Array.from({ length: 21 }, (_, row) =>
    Array.from({ length: 21 }, (_, col) => {
      const finders = [finderCell(row, col, 0, 0), finderCell(row, col, 0, 14), finderCell(row, col, 14, 0)];
      const fixed = finders.find((value) => value !== null);
      if (fixed !== undefined) return fixed;
      const char = seed.charCodeAt((row * 21 + col) % Math.max(seed.length, 1)) || 17;
      return ((char * 7 + row * 13 + col * 19 + row * col) % 11) < 5;
    }),
  ), [seed]);

  return (
    <View style={styles.qrFrame} accessibilityLabel="QR Code fictício, sem validade para pagamento">
      {matrix.map((row, rowIndex) => (
        <View key={`qr-row-${rowIndex}`} style={styles.qrRow}>
          {row.map((black, colIndex) => (
            <View key={`qr-cell-${rowIndex}-${colIndex}`} style={[styles.qrCell, black ? styles.qrBlack : styles.qrWhite]} />
          ))}
        </View>
      ))}
    </View>
  );
}

export default function Pagamento({ mudarTela, pedido, onConfirmarPagamento }) {
  const [metodo, setMetodo] = useState('PIX');
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [card, setCard] = useState({ titular: '', numero: '', validade: '', cvv: '' });
  const total = useMemo(() => Number(pedido?.total || 0), [pedido]);
  const pixCode = `STREETCAR-DEMO-NAO-PAGAVEL-RESERVA-${pedido?.id || 'NOVA'}-${Math.round(total * 100)}`;
  const selectedMethod = METHODS.find((item) => item.id === metodo);

  const continuar = async () => {
    if (!pedido || !pedido.items?.length) {
      Alert.alert('Carrinho vazio', 'Adicione um veículo antes de continuar.');
      mudarTela('home');
      return;
    }

    setLoading(true);
    try {
      // Os campos de cartão ficam apenas no estado desta tela e nunca são enviados à API.
      // Pix e cartões são modos demonstrativos; só o Mercado Pago inicia uma cobrança externa.
      setCheckoutError('');
      await onConfirmarPagamento({
        ...pedido,
        metodoPagamento: metodo,
        modoDemonstracao: metodo !== 'CHECKOUT',
      });
    } catch (error) {
      const message = error.message || 'Verifique sua conexão e tente novamente.';
      setCheckoutError(message);
      Alert.alert('Não foi possível iniciar o pagamento', message);
    } finally {
      setLoading(false);
    }
  };

  const renderPix = () => (
    <View style={styles.methodPanel}>
      <View style={styles.panelHeader}>
        <View style={styles.panelIcon}><Text style={styles.panelIconText}>▦</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.panelTitle}>Pix demonstrativo</Text>
          <Text style={styles.panelSubtitle}>QR Code fictício para apresentação do projeto</Text>
        </View>
        <Text style={styles.demoTag}>DEMO</Text>
      </View>
      <View style={styles.qrArea}>
        <FakeQrCode seed={pixCode} />
        <Text style={styles.qrCaption}>QR CODE FICTÍCIO</Text>
      </View>
      <Text style={styles.codeLabel}>Código de demonstração</Text>
      <View style={styles.pixCodeBox}><Text selectable style={styles.pixCode}>{pixCode}</Text></View>
      <Text style={styles.demoWarning}>Este QR Code e o código acima não são válidos para transferência. Nenhum pagamento Pix será realizado.</Text>
    </View>
  );

  const renderCard = () => (
    <View style={styles.methodPanel}>
      <View style={styles.panelHeader}>
        <View style={styles.panelIcon}><Text style={styles.panelIconText}>▣</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.panelTitle}>{metodo === 'CREDIT_CARD' ? 'Cartão de crédito' : 'Cartão de débito'}</Text>
          <Text style={styles.panelSubtitle}>Preencha com dados fictícios, se desejar</Text>
        </View>
        <Text style={styles.demoTag}>DEMO</Text>
      </View>
      <View style={styles.cardBrandRow}>
        <Text style={styles.cardBrand}>VISA</Text>
        <Text style={[styles.cardBrand, styles.mastercard]}>mastercard</Text>
        <Text style={styles.cardBrand}>ELO</Text>
      </View>
      <Text style={styles.inputLabel}>Nome impresso no cartão (opcional)</Text>
      <TextInput
        value={card.titular}
        onChangeText={(value) => setCard((previous) => ({ ...previous, titular: value }))}
        placeholder="NOME DE DEMONSTRAÇÃO"
        placeholderTextColor="#777d8b"
        autoCapitalize="characters"
        style={styles.input}
      />
      <Text style={styles.inputLabel}>Número do cartão (opcional)</Text>
      <TextInput
        value={card.numero}
        onChangeText={(value) => setCard((previous) => ({ ...previous, numero: value.replace(/[^0-9 ]/g, '').slice(0, 19) }))}
        placeholder="0000 0000 0000 0000"
        placeholderTextColor="#777d8b"
        keyboardType="numeric"
        maxLength={19}
        style={styles.input}
      />
      <View style={styles.cardFieldsRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.inputLabel}>Validade (opcional)</Text>
          <TextInput
            value={card.validade}
            onChangeText={(value) => setCard((previous) => ({ ...previous, validade: value.slice(0, 5) }))}
            placeholder="MM/AA"
            placeholderTextColor="#777d8b"
            keyboardType="numeric"
            maxLength={5}
            style={styles.input}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.inputLabel}>CVV (opcional)</Text>
          <TextInput
            value={card.cvv}
            onChangeText={(value) => setCard((previous) => ({ ...previous, cvv: value.replace(/\D/g, '').slice(0, 4) }))}
            placeholder="123"
            placeholderTextColor="#777d8b"
            keyboardType="numeric"
            maxLength={4}
            secureTextEntry
            style={styles.input}
          />
        </View>
      </View>
      <View style={styles.demoWarningBox}>
        <Text style={styles.demoWarningTitle}>Atenção: ambiente demonstrativo</Text>
        <Text style={styles.demoWarning}>Todos os campos são opcionais. Não informe dados de um cartão real. Os valores digitados não são enviados ao backend, não são armazenados e não geram cobrança.</Text>
      </View>
    </View>
  );

  const renderMercadoPago = () => (
    <View style={styles.methodPanel}>
      <View style={styles.panelHeader}>
        <View style={[styles.panelIcon, styles.mpIcon]}><Text style={styles.mpIconText}>MP</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.panelTitle}>Pagar com Mercado Pago</Text>
          <Text style={styles.panelSubtitle}>Checkout Pro oficial</Text>
        </View>
        <Text style={styles.secureTag}>SEGURO</Text>
      </View>
      <Text style={styles.mpDescription}>Ao continuar, o StreetCar solicitará ao backend Java uma preferência de pagamento. Você será direcionado ao ambiente oficial do Mercado Pago para escolher Pix, cartão ou outro meio disponível.</Text>
      <View style={styles.mpSteps}>
        <Text style={styles.mpStep}>1. O backend cria a preferência usando o Access Token protegido.</Text>
        <Text style={styles.mpStep}>2. O Checkout Pro abre no ambiente do Mercado Pago.</Text>
        <Text style={styles.mpStep}>3. A confirmação é atualizada pelo retorno/webhook do provedor.</Text>
      </View>
      <Text style={styles.demoWarning}>O pagamento real só estará disponível quando o Access Token de teste do Mercado Pago estiver configurado no backend.</Text>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Pressable onPress={() => mudarTela('carrinho')}><Text style={styles.back}>‹ Voltar ao carrinho</Text></Pressable>
      <Text style={styles.title}>Finalizar locação</Text>
      <Text style={styles.subtitle}>Escolha a forma de pagamento e confira os dados da sua reserva.</Text>
      {pedido?.id ? <Text style={styles.reservationSaved}>Reserva #{pedido.id} já registrada. Você pode escolher outra forma de pagamento sem criar uma nova reserva.</Text> : null}

      <View style={styles.summary}>
        <Text style={styles.section}>Resumo da locação</Text>
        {(pedido?.items || []).map((item, index) => (
          <View key={`${item.id}-${index}`} style={styles.item}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.nome}</Text>
              <Text style={styles.itemDetail}>{item.dias} diária(s) • {item.dataInicio || 'Retirada a combinar'}</Text>
            </View>
            <Text style={styles.itemValue}>{formatCurrency(Number(item.precoDia) * Number(item.dias || 1))}</Text>
          </View>
        ))}
        <View style={styles.divider} />
        <View style={styles.totalRow}><Text style={styles.totalLabel}>Total da locação</Text><Text style={styles.total}>{formatCurrency(total)}</Text></View>
      </View>

      <Text style={styles.sectionTitle}>Forma de pagamento</Text>
      <View style={styles.methodList}>
        {METHODS.map((method) => (
          <Pressable
            key={method.id}
            testID={`payment-method-${method.id.toLowerCase()}`}
            accessibilityRole="radio"
            accessibilityState={{ checked: metodo === method.id }}
            onPress={() => { setMetodo(method.id); setCheckoutError(''); }}
            style={[styles.methodOption, metodo === method.id && styles.methodSelected]}
          >
            <View style={[styles.methodIcon, metodo === method.id && styles.methodIconSelected]}><Text style={[styles.methodIconText, metodo === method.id && styles.methodIconTextSelected]}>{method.icon}</Text></View>
            <View style={{ flex: 1 }}>
              <View style={styles.methodHeading}><Text style={styles.methodTitle}>{method.title}</Text>{method.badge ? <Text style={styles.badge}>{method.badge}</Text> : null}</View>
              <Text style={styles.methodSubtitle}>{method.subtitle}</Text>
            </View>
            <View style={[styles.radio, metodo === method.id && styles.radioSelected]}>{metodo === method.id ? <View style={styles.radioInner} /> : null}</View>
          </Pressable>
        ))}
      </View>

      {metodo === 'PIX' ? renderPix() : null}
      {metodo === 'CREDIT_CARD' || metodo === 'DEBIT_CARD' ? renderCard() : null}
      {metodo === 'CHECKOUT' ? renderMercadoPago() : null}

      {checkoutError ? (
        <View style={styles.errorBox} accessibilityRole="alert">
          <Text style={styles.errorTitle}>Não foi possível abrir o Mercado Pago</Text>
          <Text style={styles.errorText}>{checkoutError}</Text>
          {metodo === 'CHECKOUT' ? <Text style={styles.errorHint}>Confira se o backend foi iniciado com MERCADOPAGO_ACCESS_TOKEN configurado. O token deve ficar somente no backend Java.</Text> : null}
        </View>
      ) : null}

      <View style={styles.bottomSummary}>
        <Text style={styles.bottomLabel}>Total a pagar</Text>
        <Text style={styles.bottomTotal}>{formatCurrency(total)}</Text>
      </View>
      <Pressable disabled={loading} style={[styles.button, loading && styles.buttonDisabled]} onPress={continuar}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{metodo === 'CHECKOUT' ? 'Continuar para o Mercado Pago' : 'Confirmar demonstração'}</Text>}
      </Pressable>
      {metodo !== 'CHECKOUT' ? <Text style={styles.noCharge}>Modo demonstração: nenhuma cobrança será realizada.</Text> : null}
      <Pressable style={styles.cancel} onPress={() => mudarTela('carrinho')}><Text style={styles.cancelText}>Revisar carrinho</Text></Pressable>
      <Text style={styles.footerSecurity}>Seus dados de cartão não são necessários para demonstrar o fluxo e nunca são enviados pelo StreetCar.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, width: '100%', backgroundColor: '#11141c', padding: 18, paddingTop: 48, paddingBottom: 38 },
  back: { color: '#ff8b57', fontWeight: '800', marginBottom: 18 },
  title: { color: '#fff', fontWeight: '900', fontSize: 25, letterSpacing: 0.2 },
  subtitle: { color: '#9ba2b1', fontSize: 13, marginTop: 6, marginBottom: 18, lineHeight: 19 },
  reservationSaved: { color: '#b8e8c7', backgroundColor: '#1d342a', borderColor: '#315c43', borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 11, lineHeight: 16, marginBottom: 14 },
  summary: { backgroundColor: '#1c202b', borderRadius: 16, padding: 16, borderColor: '#303746', borderWidth: 1 },
  section: { color: '#ff8b57', fontWeight: '900', marginBottom: 12, fontSize: 13 },
  item: { flexDirection: 'row', alignItems: 'center', marginBottom: 11 },
  itemName: { color: '#fff', fontWeight: '800', fontSize: 13 },
  itemDetail: { color: '#939aaa', fontSize: 11, marginTop: 3 },
  itemValue: { color: '#e4e7ed', fontWeight: '800', marginLeft: 8 },
  divider: { height: 1, backgroundColor: '#343b49', marginVertical: 6 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: '#dce1e9', fontWeight: '800' },
  total: { color: '#ff702b', fontSize: 20, fontWeight: '900' },
  sectionTitle: { color: '#fff', fontWeight: '900', marginTop: 24, marginBottom: 11, fontSize: 16 },
  methodList: { gap: 9 },
  methodOption: { flexDirection: 'row', alignItems: 'center', padding: 13, backgroundColor: '#1c202b', borderColor: '#303746', borderWidth: 1, borderRadius: 13, minHeight: 76 },
  methodSelected: { borderColor: '#ff6b2b', backgroundColor: '#29212a' },
  methodIcon: { width: 40, height: 40, borderRadius: 11, backgroundColor: '#292f3d', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  methodIconSelected: { backgroundColor: '#482b20' },
  methodIconText: { color: '#aeb5c2', fontWeight: '900', fontSize: 18 },
  methodIconTextSelected: { color: '#ff8b57' },
  methodHeading: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  methodTitle: { color: '#fff', fontWeight: '900', fontSize: 13 },
  badge: { color: '#ff9a68', fontSize: 8, fontWeight: '900', marginLeft: 8, letterSpacing: 0.5 },
  methodSubtitle: { color: '#969eae', fontSize: 10, marginTop: 4, lineHeight: 15 },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 2, borderColor: '#657084', marginLeft: 8, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: '#ff6b2b' },
  radioInner: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#ff6b2b' },
  methodPanel: { backgroundColor: '#1c202b', borderWidth: 1, borderColor: '#303746', borderRadius: 15, padding: 15, marginTop: 13 },
  panelHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  panelIcon: { width: 38, height: 38, backgroundColor: '#292f3d', borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  panelIconText: { color: '#ff8b57', fontWeight: '900', fontSize: 19 },
  mpIcon: { backgroundColor: '#203b5a' },
  mpIconText: { color: '#73b9ff', fontWeight: '900', fontSize: 12 },
  panelTitle: { color: '#fff', fontSize: 13, fontWeight: '900' },
  panelSubtitle: { color: '#929aaa', fontSize: 10, marginTop: 3 },
  demoTag: { color: '#ffc078', backgroundColor: '#47351e', overflow: 'hidden', borderRadius: 5, paddingVertical: 4, paddingHorizontal: 7, fontSize: 8, fontWeight: '900' },
  secureTag: { color: '#8dd9b0', backgroundColor: '#1d3a31', overflow: 'hidden', borderRadius: 5, paddingVertical: 4, paddingHorizontal: 7, fontSize: 8, fontWeight: '900' },
  qrArea: { alignItems: 'center', paddingVertical: 12 },
  qrFrame: { backgroundColor: '#fff', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#dce2eb' },
  qrRow: { flexDirection: 'row' },
  qrCell: { width: 5, height: 5, margin: 0.5 },
  qrBlack: { backgroundColor: '#171a20' },
  qrWhite: { backgroundColor: '#fff' },
  qrCaption: { color: '#ffb37f', fontSize: 9, fontWeight: '900', letterSpacing: 1.5, marginTop: 9 },
  codeLabel: { color: '#cdd3df', fontSize: 10, fontWeight: '800', marginTop: 5, marginBottom: 6 },
  pixCodeBox: { backgroundColor: '#11141c', borderWidth: 1, borderColor: '#363e4d', borderRadius: 8, padding: 10 },
  pixCode: { color: '#cbd2df', fontSize: 10, lineHeight: 16 },
  cardBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 15 },
  cardBrand: { color: '#d4dbea', backgroundColor: '#2b3241', borderRadius: 5, paddingVertical: 5, paddingHorizontal: 8, fontSize: 9, fontWeight: '900', overflow: 'hidden' },
  mastercard: { color: '#ffb18c' },
  inputLabel: { color: '#cbd2de', fontSize: 10, fontWeight: '800', marginBottom: 6, marginTop: 4 },
  input: { height: 43, backgroundColor: '#11141c', borderRadius: 8, paddingHorizontal: 11, color: '#fff', borderWidth: 1, borderColor: '#343c4b', marginBottom: 10, fontSize: 12 },
  cardFieldsRow: { flexDirection: 'row', gap: 10 },
  demoWarningBox: { backgroundColor: '#3a2d1e', borderColor: '#6c4e2a', borderWidth: 1, borderRadius: 9, padding: 11, marginTop: 2 },
  demoWarningTitle: { color: '#ffd49b', fontSize: 10, fontWeight: '900', marginBottom: 4 },
  demoWarning: { color: '#d8bc98', fontSize: 10, lineHeight: 16, marginTop: 8 },
  mpDescription: { color: '#c5ccd8', fontSize: 11, lineHeight: 17 },
  mpSteps: { backgroundColor: '#111a25', borderRadius: 9, padding: 11, marginTop: 12, gap: 8 },
  mpStep: { color: '#a9bed3', fontSize: 10, lineHeight: 15 },
  bottomSummary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 },
  bottomLabel: { color: '#aab1bf', fontWeight: '800', fontSize: 12 },
  bottomTotal: { color: '#ff702b', fontWeight: '900', fontSize: 22 },
  button: { minHeight: 50, backgroundColor: '#ff5b16', borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 12, paddingHorizontal: 14 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  noCharge: { color: '#e7b77d', fontSize: 10, textAlign: 'center', marginTop: 9 },
  errorBox: { backgroundColor: '#431f24', borderColor: '#a33b48', borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 14 },
  errorTitle: { color: '#ffc0c6', fontSize: 12, fontWeight: '900', marginBottom: 5 },
  errorText: { color: '#ffe4e6', fontSize: 11, lineHeight: 16 },
  errorHint: { color: '#eab0b5', fontSize: 10, lineHeight: 15, marginTop: 7 },
  cancel: { alignItems: 'center', padding: 13 },
  cancelText: { color: '#aeb5c2', fontWeight: '800', fontSize: 11 },
  footerSecurity: { color: '#70798a', fontSize: 9, lineHeight: 14, textAlign: 'center', paddingHorizontal: 10 },
});
