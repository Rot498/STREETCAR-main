import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View, Pressable, Image, ScrollView, TextInput } from 'react-native';
import { formatCurrency } from './utils/format';

function todayIso() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
function daysBetween(start, end) {
  const a = new Date(`${start}T12:00:00`);
  const b = new Date(`${end}T12:00:00`);
  return Math.ceil((b - a) / 86400000);
}

export default function DetalhesProduto({ mudarTela, telaAnterior, produto, adicionarAoCarrinho }) {
  const [dataInicio, setDataInicio] = useState(todayIso());
  const [dataFim, setDataFim] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 1); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); });
  const [tipoContratacao, setTipoContratacao] = useState('ALUGAR');
  const dias = useMemo(() => daysBetween(dataInicio, dataFim), [dataInicio, dataFim]);

  if (!produto) return <View style={styles.empty}><Text style={styles.text}>Veículo não selecionado.</Text><Pressable onPress={() => mudarTela('home')}><Text style={styles.link}>Voltar</Text></Pressable></View>;

  const add = () => {
    const today = todayIso();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataInicio) || !/^\d{4}-\d{2}-\d{2}$/.test(dataFim) || !Number.isFinite(dias) || dias < 1 || dias > 90 || dataInicio < today) {
      Alert.alert('Período inválido', 'A retirada deve ser hoje ou no futuro, e a devolução deve ocorrer depois da retirada. O período máximo é de 90 diárias. Use AAAA-MM-DD.');
      return;
    }
    adicionarAoCarrinho({ ...produto, dataInicio, dataFim, dias, tipoContratacao });
    mudarTela('carrinho');
  };

  const reservedOrRented = ['RESERVADO', 'ALUGADO'].includes(String(produto.status || '').toUpperCase());
  return <ScrollView contentContainerStyle={styles.container}>
    <Pressable onPress={() => mudarTela(telaAnterior || 'home')} style={styles.voltar}><Text style={styles.text}>← Voltar</Text></Pressable>
    <Image source={{ uri: produto.imagem }} style={styles.image} />
    <View style={styles.card}>
      <Text style={styles.name}>{produto.nome}</Text><Text style={styles.sub}>{produto.ano} • {produto.categoria}</Text>
      <Text style={styles.price}>{formatCurrency(produto.precoDia)} /dia</Text>
      {reservedOrRented ? <Text style={styles.statusNote}>Status atual na frota: {String(produto.status).toUpperCase()}. A disponibilidade do período será validada pelo servidor antes de confirmar.</Text> : null}
      <View style={styles.divider} />
      <View style={styles.specs}><Text style={styles.spec}>{produto.lugares || 5} lugares</Text><Text style={styles.spec}>{produto.cambio || 'Câmbio não informado'}</Text><Text style={styles.spec}>{produto.arCondicionado === false ? 'Sem ar-condicionado' : 'Ar-condicionado'}</Text><Text style={styles.spec}>Combustível {produto.combustivel || 'não informado'}</Text></View>
      <Text style={styles.title}>Descrição</Text><Text style={styles.desc}>{produto.descricao}</Text>
      <Text style={styles.title}>Período</Text>
      <Text style={styles.label}>Retirada (AAAA-MM-DD)</Text><TextInput style={styles.input} value={dataInicio} onChangeText={setDataInicio} placeholder="2026-12-01" placeholderTextColor="#777" />
      <Text style={styles.label}>Devolução (AAAA-MM-DD)</Text><TextInput style={styles.input} value={dataFim} onChangeText={setDataFim} placeholder="2026-12-03" placeholderTextColor="#777" />
      <View style={styles.totalBox}><Text style={styles.totalText}>{dias > 0 ? `${dias} diária(s) • ${formatCurrency(Number(produto.precoDia) * dias)}` : 'A devolução deve ser posterior à retirada'}</Text></View>

      <Text style={styles.title}>Como deseja contratar?</Text>
      <Pressable onPress={() => setTipoContratacao('ALUGAR')} style={[styles.choice, tipoContratacao === 'ALUGAR' && styles.choiceSelected]}>
        <View style={{ flex: 1 }}><Text style={styles.choiceTitle}>Alugar agora</Text><Text style={styles.choiceDescription}>Segue para pagamento. Após a aprovação, o veículo ficará com status ALUGADO.</Text></View>
        <View style={[styles.radio, tipoContratacao === 'ALUGAR' && styles.radioSelected]}>{tipoContratacao === 'ALUGAR' ? <View style={styles.radioDot} /> : null}</View>
      </Pressable>
      <Pressable onPress={() => setTipoContratacao('RESERVAR')} style={[styles.choice, tipoContratacao === 'RESERVAR' && styles.choiceSelected]}>
        <View style={{ flex: 1 }}><Text style={styles.choiceTitle}>Apenas reservar</Text><Text style={styles.choiceDescription}>Guarda o veículo para o período escolhido, sem pagamento agora. O status ficará RESERVADO.</Text></View>
        <View style={[styles.radio, tipoContratacao === 'RESERVAR' && styles.radioSelected]}>{tipoContratacao === 'RESERVAR' ? <View style={styles.radioDot} /> : null}</View>
      </Pressable>
      <Pressable style={styles.button} onPress={add}><Text style={styles.buttonText}>{tipoContratacao === 'RESERVAR' ? 'Adicionar para reservar' : 'Adicionar para alugar'}</Text></Pressable>
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#16181f', padding: 15, paddingTop: 40 },
  voltar: { marginBottom: 15 }, text: { color: '#fff', fontWeight: 'bold' },
  image: { width: '100%', height: 200, borderRadius: 10, backgroundColor: '#21232d', marginBottom: 15 },
  card: { backgroundColor: '#21232d', borderRadius: 12, padding: 18, borderWidth: 1, borderColor: '#2d313d' },
  name: { fontSize: 20, fontWeight: 'bold', color: '#fff' }, sub: { color: '#888', fontSize: 13, marginTop: 3 },
  price: { color: '#ff5500', fontWeight: 'bold', fontSize: 17, marginTop: 6 },
  statusNote: { color: '#ffc58f', backgroundColor: '#33281f', borderRadius: 8, padding: 9, marginTop: 10, fontSize: 10, lineHeight: 15 },
  divider: { height: 1, backgroundColor: '#2d313d', marginVertical: 13 },
  specs: { flexDirection: 'row', flexWrap: 'wrap' }, spec: { color: '#ccc', width: '50%', fontSize: 12, marginBottom: 9 },
  title: { color: '#fff', fontWeight: 'bold', fontSize: 14, marginTop: 12 },
  desc: { color: '#999', fontSize: 12, lineHeight: 18, marginTop: 5, marginBottom: 12 },
  label: { color: '#aaa', fontSize: 11, marginTop: 9, marginBottom: 4 },
  input: { height: 42, backgroundColor: '#16181f', borderRadius: 7, paddingHorizontal: 12, color: '#fff', borderWidth: 1, borderColor: '#3b4050' },
  totalBox: { backgroundColor: '#16181f', padding: 12, borderRadius: 8, marginTop: 12, marginBottom: 4 }, totalText: { color: '#ff8b57', fontWeight: 'bold', textAlign: 'center', fontSize: 12 },
  choice: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#3b4050', borderRadius: 10, padding: 12, marginTop: 9, backgroundColor: '#181b24' },
  choiceSelected: { borderColor: '#ff6b2b', backgroundColor: '#2c211f' }, choiceTitle: { color: '#fff', fontWeight: '900', fontSize: 12 },
  choiceDescription: { color: '#a5adbb', fontSize: 10, lineHeight: 15, marginTop: 4, paddingRight: 8 },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 2, borderColor: '#667084', alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  radioSelected: { borderColor: '#ff6b2b' }, radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#ff6b2b' },
  button: { backgroundColor: '#ff5500', height: 45, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 15 },
  buttonText: { color: '#fff', fontWeight: 'bold' }, empty: { flex: 1, backgroundColor: '#16181f', alignItems: 'center', justifyContent: 'center' }, link: { color: '#ff5500', marginTop: 10 }
});
