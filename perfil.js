import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TextInput, Pressable, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { isValidEmail, normalizeEmail } from './utils/validators';
import { api } from './services/api';

export default function Perfil({ mudarTela, usuarioLogado, atualizarUsuario }) {
  const [form, setForm] = useState({ nome: '', email: '', telefone: '', cpf: '', cnh: '' });
  const [editando, setEditando] = useState(false);
  const [loading, setLoading] = useState(false);
  useEffect(() => { setForm({ nome: usuarioLogado?.nome || '', email: usuarioLogado?.email || '', telefone: usuarioLogado?.telefone || '', cpf: usuarioLogado?.cpf || '', cnh: usuarioLogado?.cnh || '' }); }, [usuarioLogado]);
  const salvar = async () => {
    if (!String(form.nome).trim() || !String(form.telefone).trim() || !isValidEmail(form.email)) return Alert.alert('Erro', 'Informe nome, telefone e um e-mail válido.');
    setLoading(true);
    try {
      const updated = await api.updateProfile({ ...form, email: normalizeEmail(form.email) });
      atualizarUsuario({ ...usuarioLogado, ...updated });
      setEditando(false);
      Alert.alert('Sucesso', 'Perfil atualizado no servidor.');
    } catch (error) { Alert.alert('Não foi possível salvar', error.message); }
    finally { setLoading(false); }
  };
  return <ScrollView contentContainerStyle={styles.container}>
    <Text style={styles.title}>Meu Perfil</Text>
    <View style={styles.header}><View style={styles.avatar}><Text style={styles.avatarText}>{(form.nome || 'U').charAt(0).toUpperCase()}</Text></View><Text style={styles.name}>{form.nome || 'Usuário'}</Text><Text style={styles.email}>{form.email}</Text></View>
    <View style={styles.card}><Text style={styles.section}>Dados da conta</Text>
      {[[ 'nome', 'Nome completo' ], [ 'email', 'E-mail' ], [ 'telefone', 'Telefone' ], [ 'cpf', 'CPF' ], [ 'cnh', 'CNH' ]].map(([key, label]) => <View key={key}><Text style={styles.label}>{label}</Text><TextInput style={[styles.input, !editando && styles.disabled]} value={form[key]} onChangeText={(value) => setForm({ ...form, [key]: value })} editable={editando && key !== 'email'} keyboardType={key === 'telefone' || key === 'cpf' || key === 'cnh' ? 'numeric' : key === 'email' ? 'email-address' : 'default'} /></View>)}
      {editando ? <Pressable disabled={loading} style={styles.button} onPress={salvar}>{loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Salvar alterações</Text>}</Pressable> : <Pressable style={styles.edit} onPress={() => setEditando(true)}><Text style={styles.buttonText}>Editar informações</Text></Pressable>}
    </View>
    <Pressable style={styles.option} onPress={() => mudarTela('pedidos')}><Text style={styles.optionText}>Ver minhas reservas e locações</Text></Pressable>
    <Pressable style={styles.option} onPress={() => mudarTela('contato')}><Text style={styles.optionText}>Contato e suporte</Text></Pressable>
    <Pressable style={[styles.option, { borderColor: '#dc2626' }]} onPress={() => { atualizarUsuario(null); }}><Text style={{ color: '#dc2626', fontWeight: 'bold' }}>Sair</Text></Pressable>
  </ScrollView>;
}
const styles = StyleSheet.create({ container: { flexGrow: 1, width: '100%', backgroundColor: '#16181f', paddingTop: 45, paddingHorizontal: 15, paddingBottom: 30 }, title: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 15 }, header: { backgroundColor: '#21232d', borderRadius: 12, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: '#2d313d', marginBottom: 15 }, avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#ff5500', alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#fff', fontSize: 24 }, name: { color: '#fff', fontWeight: 'bold', fontSize: 15, marginTop: 8 }, email: { color: '#888', fontSize: 12 }, card: { backgroundColor: '#21232d', borderRadius: 12, padding: 15, borderWidth: 1, borderColor: '#2d313d' }, section: { color: '#ff5500', fontWeight: 'bold', marginBottom: 12 }, label: { color: '#aaa', fontSize: 11, marginBottom: 4 }, input: { height: 40, backgroundColor: '#16181f', borderRadius: 6, paddingHorizontal: 10, color: '#fff', borderWidth: 1, borderColor: '#ff5500', marginBottom: 10 }, disabled: { borderColor: '#2d313d', color: '#aaa' }, button: { height: 42, backgroundColor: '#ff5500', borderRadius: 7, alignItems: 'center', justifyContent: 'center' }, edit: { height: 42, backgroundColor: '#2d313d', borderRadius: 7, alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#fff', fontWeight: 'bold' }, option: { backgroundColor: '#21232d', borderRadius: 8, padding: 13, marginTop: 10, borderWidth: 1, borderColor: '#2d313d' }, optionText: { color: '#fff', fontWeight: 'bold' } });
