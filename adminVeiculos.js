import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { formatCurrency } from './utils/format';
import { shareJson } from './services/exportJson';

const EMPTY_VEHICLE = {
  nome: '',
  categoria: 'Sedan',
  ano: '2026',
  precoDia: '',
  imagem: '',
  descricao: '',
  lugares: '5',
  cambio: 'Automático',
  combustivel: 'Flex',
  arCondicionado: true,
  disponivel: true,
};

const FORM_FIELDS = [
  ['nome', 'Nome'],
  ['categoria', 'Categoria (Hatch, Sedan ou SUV)'],
  ['ano', 'Ano'],
  ['precoDia', 'Preço por dia'],
  ['imagem', 'URL da imagem'],
  ['descricao', 'Descrição'],
  ['lugares', 'Quantidade de lugares'],
  ['cambio', 'Câmbio (Manual ou Automático)'],
  ['combustivel', 'Combustível'],
];

export default function AdminVeiculos({
  mudarTela,
  veiculos = [],
  criarVeiculo,
  atualizarVeiculo,
  excluirVeiculo,
  exportarDados,
  abrirGestao,
  onLogout,
}) {
  const [form, setForm] = useState(EMPTY_VEHICLE);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const resetForm = () => {
    setForm(EMPTY_VEHICLE);
    setEditId(null);
  };

  const save = async () => {
    const nome = String(form.nome || '').trim();
    const precoDia = Number(String(form.precoDia).replace(',', '.'));
    const ano = Number(form.ano);

    if (!nome) {
      Alert.alert('Campo obrigatório', 'Informe o nome do veículo.');
      return;
    }

    if (!Number.isFinite(precoDia) || precoDia <= 0) {
      Alert.alert('Preço inválido', 'Informe um preço por dia maior que zero.');
      return;
    }

    if (!Number.isInteger(ano) || ano < 1900 || ano > 2100) {
      Alert.alert('Ano inválido', 'Informe um ano válido para o veículo.');
      return;
    }

    const payload = {
      ...form,
      nome,
      ano,
      precoDia,
      lugares: Number(form.lugares || 5),
      arCondicionado: Boolean(form.arCondicionado),
      disponivel: Boolean(form.disponivel),
      categoria: String(form.categoria || 'Sedan').trim(),
      imagem: String(form.imagem || '').trim(),
      descricao: String(form.descricao || '').trim(),
    };

    try {
      if (editId !== null) {
        await atualizarVeiculo(editId, payload);
      } else {
        await criarVeiculo(payload);
      }
      resetForm();
      setShowForm(false);
      Alert.alert('Sucesso', editId !== null ? 'Veículo atualizado.' : 'Veículo cadastrado.');
    } catch (error) {
      Alert.alert('Não foi possível salvar', error.message || 'Verifique a conexão com o servidor.');
    }
  };

  const edit = (vehicle) => {
    setForm({
      ...EMPTY_VEHICLE,
      ...vehicle,
      ano: String(vehicle.ano ?? ''),
      precoDia: String(vehicle.precoDia ?? ''),
      lugares: String(vehicle.lugares ?? 5),
    });
    setEditId(vehicle.id);
    setShowForm(true);
  };

  const remove = (id) => {
    Alert.alert(
      'Excluir veículo',
      'Deseja realmente excluir este veículo?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => { try { await excluirVeiculo(id); Alert.alert('Sucesso', 'Veículo removido do catálogo.'); } catch (error) { Alert.alert('Não foi possível excluir', error.message); } },
        },
      ],
    );
  };

  const handleExport = async () => {
    try {
      if (typeof exportarDados === 'function') {
        await exportarDados();
      } else {
        await shareJson({ veiculos }, 'StreetCar JSON');
      }
    } catch (error) {
      Alert.alert('Não foi possível exportar', error.message || 'Tente novamente.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Gerenciar Veículos</Text>
        <Pressable onPress={() => mudarTela('dashboard')}>
          <Text style={styles.link}>Dashboard</Text>
        </Pressable>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={styles.button}
          onPress={() => {
            if (showForm) resetForm();
            setShowForm((visible) => !visible);
          }}
        >
          <Text style={styles.buttonText}>{showForm ? 'Fechar' : '+ Novo veículo'}</Text>
        </Pressable>

        <Pressable style={styles.secondary} onPress={handleExport}>
          <Text style={styles.secondaryText}>Exportar JSON</Text>
        </Pressable>
      </View>
      <Pressable style={styles.managementButton} onPress={abrirGestao}>
        <Text style={styles.secondaryText}>Gerenciar clientes e reservas</Text>
      </Pressable>

      {showForm && (
        <View style={styles.form}>
          {FORM_FIELDS.map(([key, label]) => (
            <TextInput
              key={key}
              style={styles.input}
              placeholder={label}
              placeholderTextColor="#777"
              value={String(form[key] ?? '')}
              onChangeText={(value) => setForm((current) => ({ ...current, [key]: value }))}
              keyboardType={key === 'ano' || key === 'precoDia' || key === 'lugares' ? 'numeric' : 'default'}
              autoCapitalize={key === 'imagem' ? 'none' : 'sentences'}
            />
          ))}

          <Pressable style={styles.toggle} onPress={() => setForm((current) => ({ ...current, arCondicionado: !current.arCondicionado }))}>
            <Text style={styles.secondaryText}>{form.arCondicionado ? '✓ Possui ar-condicionado' : 'Sem ar-condicionado'}</Text>
          </Pressable>
          <Pressable style={styles.toggle} onPress={() => setForm((current) => ({ ...current, disponivel: !current.disponivel }))}>
            <Text style={styles.secondaryText}>{form.disponivel ? '✓ Disponível no catálogo' : 'Inativo — toque para reativar'}</Text>
          </Pressable>
          <Pressable style={styles.button} onPress={save}>
            <Text style={styles.buttonText}>
              {editId !== null ? 'Salvar alterações' : 'Cadastrar veículo'}
            </Text>
          </Pressable>
        </View>
      )}

      {veiculos.map((vehicle) => (
        <View key={String(vehicle.id)} style={styles.card}>
          <View style={styles.vehicleInfo}>
            <Text style={styles.name}>{vehicle.nome}</Text>
            <Text style={styles.sub}>
              {vehicle.categoria} • {vehicle.ano}
            </Text>
            <Text style={styles.price}>{formatCurrency(vehicle.precoDia)} /dia</Text>
            <Text style={styles.sub}>{vehicle.disponivel === false ? 'INATIVO' : (vehicle.status || 'DISPONIVEL')} • {vehicle.lugares || 5} lugares</Text>
          </View>

          <View>
            <Pressable onPress={() => edit(vehicle)}>
              <Text style={styles.actionText}>Editar</Text>
            </Pressable>
            <Pressable onPress={() => remove(vehicle.id)}>
              <Text style={styles.delete}>Excluir</Text>
            </Pressable>
          </View>
        </View>
      ))}

      {veiculos.length === 0 && (
        <Text style={styles.empty}>Nenhum veículo cadastrado.</Text>
      )}

      <Pressable style={styles.logout} onPress={onLogout}>
        <Text style={styles.delete}>Sair</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    width: '100%',
    backgroundColor: '#16181f',
    padding: 20,
    paddingTop: 45,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  title: { fontSize: 19, fontWeight: 'bold', color: '#fff' },
  link: { color: '#ff5500', fontWeight: 'bold' },
  actions: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  button: {
    flex: 1,
    minHeight: 42,
    backgroundColor: '#ff5500',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  buttonText: { color: '#fff', fontWeight: 'bold' },
  secondary: {
    flex: 1,
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2d313d',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  secondaryText: { color: '#ccc', fontWeight: 'bold' },
  toggle: { minHeight: 38, borderRadius: 8, borderWidth: 1, borderColor: '#3b4050', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  managementButton: { minHeight: 40, borderRadius: 8, borderWidth: 1, borderColor: '#ff5500', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  form: {
    backgroundColor: '#21232d',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2d313d',
    marginBottom: 12,
  },
  input: {
    minHeight: 42,
    backgroundColor: '#16181f',
    borderRadius: 7,
    paddingHorizontal: 10,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#2d313d',
    marginBottom: 10,
  },
  card: {
    backgroundColor: '#21232d',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2d313d',
    flexDirection: 'row',
  },
  vehicleInfo: { flex: 1 },
  name: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  sub: { color: '#888', fontSize: 11, marginTop: 2 },
  price: { color: '#ff5500', fontWeight: 'bold', marginTop: 4 },
  actionText: { color: '#ff5500', fontWeight: 'bold', marginBottom: 8 },
  delete: { color: '#dc2626', fontWeight: 'bold' },
  empty: { color: '#aaa', textAlign: 'center', marginTop: 24 },
  logout: { alignItems: 'center', padding: 15, marginTop: 10 },
});
