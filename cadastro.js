import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, Pressable, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { validateRegistration, normalizeEmail } from './utils/validators';
import { api } from './services/api';

export default function Cadastro({ mudarTela }) {
  const [form, setForm] = useState({ nome: '', email: '', telefone: '', senha: '', confSenha: '' });
  const [loading, setLoading] = useState(false);
  const change = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const cadastrar = async () => {
    const error = validateRegistration(form);
    if (error) return Alert.alert('Erro no cadastro', error);
    setLoading(true);
    try {
      await api.register({ nome: form.nome.trim(), email: normalizeEmail(form.email), telefone: form.telefone.trim(), senha: form.senha });
      setForm({ nome: '', email: '', telefone: '', senha: '', confSenha: '' });
      mudarTela('login');
      Alert.alert('Cadastro realizado', 'Sua conta foi criada. Entre com seu e-mail e senha.');
    } catch (err) {
      Alert.alert('Não foi possível cadastrar', err.message || 'Verifique os dados e tente novamente.');
    } finally {
      setLoading(false);
    }
  };
  return <ScrollView contentContainerStyle={styles.container}><View style={styles.card}>
    <Text style={styles.title}>Criar Conta</Text>
    {[[ 'nome', 'Nome completo' ], [ 'email', 'E-mail' ], [ 'telefone', 'Telefone' ], [ 'senha', 'Senha' ], [ 'confSenha', 'Confirmar senha' ]].map(([key, placeholder]) => <TextInput key={key} style={styles.input} placeholder={placeholder} placeholderTextColor="#777" value={form[key]} onChangeText={(v) => change(key, v)} secureTextEntry={key === 'senha' || key === 'confSenha'} keyboardType={key === 'email' ? 'email-address' : key === 'telefone' ? 'phone-pad' : 'default'} autoCapitalize={key === 'email' ? 'none' : 'words'} />)}
    <Pressable disabled={loading} style={[styles.button, loading && { opacity: 0.6 }]} onPress={cadastrar}>{loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Cadastrar</Text>}</Pressable>
    <Pressable onPress={() => mudarTela('login')}><Text style={styles.footer}>Já tem uma conta? <Text style={{ color: '#ff5500' }}>Entrar</Text></Text></Pressable>
  </View></ScrollView>;
}
const styles = StyleSheet.create({ container: { flexGrow: 1, backgroundColor: '#16181f', justifyContent: 'center', alignItems: 'center', padding: 20 }, card: { width: '100%', maxWidth: 360, backgroundColor: '#21232d', padding: 25, borderRadius: 12, borderWidth: 1, borderColor: '#2d313d' }, title: { fontSize: 22, fontWeight: 'bold', color: '#ff5500', marginBottom: 20, textAlign: 'center' }, input: { width: '100%', height: 44, backgroundColor: '#16181f', borderRadius: 8, paddingHorizontal: 12, color: '#fff', marginBottom: 12, borderWidth: 1, borderColor: '#2d313d' }, button: { height: 45, backgroundColor: '#ff5500', borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginTop: 4, marginBottom: 15 }, buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 }, footer: { color: '#aaa', fontSize: 13, textAlign: 'center' } });
