import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, Pressable, Alert, ActivityIndicator } from 'react-native';
import { isValidEmail, normalizeEmail } from './utils/validators';
import { api, setAuthToken } from './services/api';

export default function Login({ mudarTela, onLogin }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);

  const entrar = async () => {
    const normalized = normalizeEmail(email);
    if (!normalized || !senha) return Alert.alert('Atenção', 'Preencha o e-mail e a senha.');
    if (!isValidEmail(normalized)) return Alert.alert('Erro', 'Informe um e-mail válido.');
    setLoading(true);
    try {
      const result = await api.login({ email: normalized, senha });
      if (!result?.token || !result?.usuario) throw new Error('A API retornou uma sessão inválida.');
      setAuthToken(result.token);
      await onLogin(result.usuario);
    } catch (error) {
      Alert.alert('Não foi possível entrar', error.message || 'Confira suas credenciais e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return <View style={styles.container}><View style={styles.card}>
    <Text style={styles.logo}>Street<Text style={{ color: '#ff5500' }}>Car</Text></Text>
    <Text style={styles.subtitle}>Entre na sua conta</Text>
    <TextInput style={styles.input} placeholder="E-mail" placeholderTextColor="#777" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
    <TextInput style={styles.input} placeholder="Senha" placeholderTextColor="#777" secureTextEntry value={senha} onChangeText={setSenha} />
    <Pressable disabled={loading} style={[styles.button, loading && { opacity: 0.6 }]} onPress={entrar}>{loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Entrar</Text>}</Pressable>
    <Pressable onPress={() => Alert.alert('Recuperação', 'Solicite a redefinição de senha à equipe StreetCar.')}><Text style={styles.link}>Esqueceu sua senha?</Text></Pressable>
    <View style={styles.divider} />
    <Pressable style={styles.outline} onPress={() => mudarTela('cadastro')}><Text style={styles.outlineText}>Criar uma conta</Text></Pressable>
    <Text style={styles.help}>Administrador de demonstração: admin@streetcar.com / admin123</Text>
  </View></View>;
}
const styles = StyleSheet.create({ container: { flex: 1, width: '100%', backgroundColor: '#16181f', alignItems: 'center', justifyContent: 'center', padding: 20 }, card: { width: '100%', maxWidth: 360, backgroundColor: '#21232d', padding: 25, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#2d313d' }, logo: { fontSize: 27, fontWeight: 'bold', color: '#fff' }, subtitle: { fontSize: 12, color: '#888', marginBottom: 25 }, input: { width: '100%', height: 45, backgroundColor: '#16181f', borderRadius: 8, paddingHorizontal: 12, color: '#fff', marginBottom: 15, borderWidth: 1, borderColor: '#2d313d' }, button: { width: '100%', height: 45, backgroundColor: '#ff5500', borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 15 }, buttonText: { color: '#fff', fontWeight: 'bold' }, link: { color: '#ff5500', fontSize: 13, marginBottom: 20 }, divider: { width: '100%', height: 1, backgroundColor: '#2d313d', marginBottom: 20 }, outline: { width: '100%', height: 45, borderRadius: 8, borderWidth: 1, borderColor: '#444', justifyContent: 'center', alignItems: 'center' }, outlineText: { color: '#ccc', fontWeight: 'bold' }, help: { color: '#737987', fontSize: 10, marginTop: 15, textAlign: 'center' } });
