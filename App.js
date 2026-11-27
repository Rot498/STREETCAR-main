import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Alert, Linking } from 'react-native';
import Login from './login';
import Cadastro from './cadastro';
import HomeCliente from './homeCliente';
import DetalhesProduto from './detalhesProdutos';
import Carrinho from './carrinho';
import Pagamento from './pagamento';
import Confirmacao from './confirmacao';
import MeusPedidos from './meusPedidos';
import Perfil from './perfil';
import AdminVeiculos from './adminVeiculos';
import AdminGestao from './adminGestao';
import DashboardScreen from './dashboardScreen';
import Contato from './contato';
import { INITIAL_VEHICLES } from './data/vehicles';
import { api, setAuthToken } from './services/api';
import { shareJson } from './services/exportJson';
import { formatDate } from './utils/format';

function addDaysIso(start, days) {
  const date = new Date(`${start}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function getUrlParams(url) {
  const query = String(url || '').split('?')[1]?.split('#')[0] || '';
  return query.split('&').filter(Boolean).reduce((result, part) => {
    const [key, ...rest] = part.split('=');
    const value = rest.join('=');
    if (key) result[decodeURIComponent(key.replace(/\+/g, ' '))] = decodeURIComponent((value || '').replace(/\+/g, ' '));
    return result;
  }, {});
}

export default function App() {
  const [telaAtual, setTelaAtual] = useState('login');
  const [telaAnterior, setTelaAnterior] = useState('login');
  const [usuarioLogado, setUsuarioLogado] = useState(null);
  const [veiculos, setVeiculos] = useState(INITIAL_VEHICLES);
  const [carrinho, setCarrinho] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [pedidosLoading, setPedidosLoading] = useState(false);
  const [pedidosErro, setPedidosErro] = useState('');
  const [pedidoAtual, setPedidoAtual] = useState(null);
  const pedidoAtualRef = useRef(null);
  const [usuariosAdmin, setUsuariosAdmin] = useState([]);
  const [reservasAdmin, setReservasAdmin] = useState([]);

  useEffect(() => {
    api.getVehicles().then((data) => { if (Array.isArray(data) && data.length) setVeiculos(data); }).catch(() => {});
  }, []);

  useEffect(() => {
    pedidoAtualRef.current = pedidoAtual;
  }, [pedidoAtual]);

  // O Checkout Pro retorna por deep link streetcar://checkout/return.
  // O status nunca é aceito somente pelos parâmetros do navegador: o app
  // consulta novamente o backend, que valida a transação com o Mercado Pago.
  useEffect(() => {
    let mounted = true;
    const handleCheckoutReturn = async (url) => {
      if (!url || !String(url).includes('checkout/return')) return;
      const params = getUrlParams(url);
      const reservationId = params.external_reference || params.reservaId;
      const providerPaymentId = params.payment_id || params.collection_id;
      setTelaAtual('confirmacao');

      try {
        let order = pedidoAtualRef.current;
        if ((!order || (reservationId && String(order.id) !== String(reservationId))) && reservationId) {
          const [reservation, payment] = await Promise.all([
            api.getReservation(reservationId),
            api.getPaymentStatusForReservation(reservationId, providerPaymentId),
          ]);
          order = {
            ...reservation,
            metodoPagamento: 'CHECKOUT',
            pagamentoId: payment.id,
            checkoutUrl: payment.initPoint,
            pagamentoDemo: false,
          };
          pedidoAtualRef.current = order;
          if (mounted) setPedidoAtual(order);
        }

        if (order?.pagamentoId) {
          const result = await api.getPaymentStatus(order.pagamentoId, providerPaymentId);
          const providerStatus = String(result.status || 'PENDING').toUpperCase();
          const reservationStatus = String(result.reservaStatus || '').toUpperCase();
          const status = reservationStatus || (providerStatus === 'APPROVED' ? 'ALUGADO'
            : providerStatus === 'REJECTED' ? 'RECUSADO'
              : providerStatus === 'CANCELLED' ? 'CANCELADO' : 'AGUARDANDO_PAGAMENTO');
          const updated = {
            ...order,
            status,
            statusVeiculo: status === 'ALUGADO' ? 'ALUGADO' : status === 'RESERVADO' || status === 'AGUARDANDO_PAGAMENTO' ? 'RESERVADO' : 'DISPONIVEL',
            statusPagamento: providerStatus,
            providerPaymentId: result.providerPaymentId || providerPaymentId || order.providerPaymentId,
          };
          pedidoAtualRef.current = updated;
          if (mounted) {
            setPedidoAtual(updated);
            setPedidos((previous) => [updated, ...previous.filter((item) => String(item.id) !== String(updated.id))]);
            carregarPedidos().catch(() => {});
            api.getVehicles().then((list) => { if (Array.isArray(list)) setVeiculos(list); }).catch(() => {});
          }
        }
      } catch (error) {
        if (mounted) Alert.alert('Retorno do Mercado Pago', error.message || 'Voltamos ao StreetCar, mas ainda não foi possível consultar a transação. Toque em Consultar status na tela de confirmação.');
      }
    };

    const subscription = Linking.addEventListener('url', ({ url }) => handleCheckoutReturn(url));
    Linking.getInitialURL().then((url) => { if (url) handleCheckoutReturn(url); }).catch(() => {});
    return () => { mounted = false; subscription.remove(); };
  }, []);

  const carregarPedidos = async () => {
    setPedidosLoading(true);
    setPedidosErro('');
    try {
      // Reservas incluem todos os estados; locações retornam contratações com status ALUGADO.
      // Fazemos merge por ID para não exibir a mesma contratação duas vezes.
      const [reservasResult, locacoesResult] = await Promise.allSettled([
        api.getOrders(),
        api.getRentals(),
      ]);
      const reservas = reservasResult.status === 'fulfilled' && Array.isArray(reservasResult.value)
        ? reservasResult.value : [];
      const locacoes = locacoesResult.status === 'fulfilled' && Array.isArray(locacoesResult.value)
        ? locacoesResult.value : [];

      if (reservasResult.status === 'rejected' && locacoesResult.status === 'rejected') {
        throw reservasResult.reason || locacoesResult.reason || new Error('Não foi possível carregar suas reservas.');
      }

      const porId = new Map();
      reservas.forEach((item) => {
        const status = String(item.status || '').toUpperCase();
        const tipo = item.tipo || (item.tipoContratacao === 'ALUGAR' || ['ALUGADO', 'APROVADO', 'PAGO', 'CONFIRMADA'].includes(status) ? 'LOCAÇÃO' : 'RESERVA');
        porId.set(String(item.id), { ...item, tipo });
      });
      locacoes.forEach((item) => {
        const key = String(item.id);
        porId.set(key, { ...(porId.get(key) || {}), ...item, tipo: 'LOCAÇÃO' });
      });

      const lista = [...porId.values()].sort((a, b) =>
        String(b.createdAt || b.data || '').localeCompare(String(a.createdAt || a.data || ''))
      );
      setPedidos(lista);
      return lista;
    } catch (error) {
      setPedidosErro(error.message || 'Não foi possível atualizar suas reservas.');
      throw error;
    } finally {
      setPedidosLoading(false);
    }
  };

  const navegarPara = (tela) => {
    setTelaAnterior(telaAtual);
    setTelaAtual(tela);
    // Atualiza os dados sempre que o cliente abre a tela de reservas,
    // inclusive após voltar do Checkout Pro ou depois de uma tentativa falha.
    if (tela === 'pedidos' && usuarioLogado && String(usuarioLogado.role || usuarioLogado.perfil || '').toUpperCase() !== 'ADMIN') {
      carregarPedidos().catch(() => {});
    }
  };

  const loginConcluido = async (usuario) => {
    setUsuarioLogado(usuario);
    if (String(usuario.role || usuario.perfil || '').toUpperCase() === 'ADMIN') {
      try {
        const [users, reservations] = await Promise.all([api.getAdminUsers(), api.getAdminReservations()]);
        setUsuariosAdmin(Array.isArray(users) ? users : []);
        setReservasAdmin(Array.isArray(reservations) ? reservations : []);
        setPedidos(Array.isArray(reservations) ? reservations : []);
      } catch (error) { Alert.alert('Aviso', `Acesso administrativo iniciado, mas não foi possível carregar todos os dados: ${error.message}`); }
      navegarPara('admin');
    } else {
      try { await carregarPedidos(); } catch { setPedidos([]); }
      navegarPara('home');
    }
  };

  const adicionarAoCarrinho = (produto) => {
    const tipoNovo = produto.tipoContratacao || 'ALUGAR';
    if (carrinho.length && carrinho.some((item) => (item.tipoContratacao || 'ALUGAR') !== tipoNovo)) {
      Alert.alert('Tipo de contratação diferente', 'O carrinho só pode ter uma modalidade por vez. Finalize ou remova os itens atuais antes de alternar entre alugar e apenas reservar.');
      return;
    }
    setCarrinho((previous) => {
      const itemId = `${produto.id}-${produto.dataInicio || 'sem-data'}-${produto.dataFim || 'sem-data'}`;
      const existing = previous.find((item) => (item.itemId || item.id) === itemId);
      if (existing) return previous.map((item) => (item.itemId || item.id) === itemId ? { ...item, dias: produto.dias, tipoContratacao: tipoNovo } : item);
      return [...previous, { ...produto, tipoContratacao: tipoNovo, itemId, dias: Number(produto.dias || 1) }];
    });
  };

  const alterarDias = (id, delta) => setCarrinho((previous) => previous.map((item) => {
    if (String(item.itemId || item.id) !== String(id)) return item;
    const dias = Math.max(1, Number(item.dias || 1) + delta);
    return { ...item, dias, dataFim: item.dataInicio ? addDaysIso(item.dataInicio, dias) : item.dataFim };
  }));

  const removerDoCarrinho = (id) => setCarrinho((previous) => previous.filter((item) => String(item.itemId || item.id) !== String(id)));

  const prepararPedido = async () => {
    if (!usuarioLogado) { Alert.alert('Entre na sua conta', 'Faça login para continuar.'); navegarPara('login'); return; }
    if (!carrinho.length) { Alert.alert('Carrinho vazio', 'Adicione pelo menos um veículo.'); return; }
    const total = carrinho.reduce((sum, item) => sum + Number(item.precoDia) * Number(item.dias || 1), 0);
    const tipoContratacao = carrinho[0].tipoContratacao || 'ALUGAR';
    const draft = {
      total,
      data: formatDate(),
      status: tipoContratacao === 'RESERVAR' ? 'RESERVADO' : 'AGUARDANDO_PAGAMENTO',
      tipoContratacao,
      usuarioId: usuarioLogado.id,
      items: carrinho.map(({ id, nome, precoDia, dias, dataInicio, dataFim, imagem }) => ({ vehicleId: id, id, nome, precoDia: Number(precoDia), dias: Number(dias || 1), dataInicio, dataFim, imagem })),
    };

    if (tipoContratacao === 'RESERVAR') {
      try {
        const reservation = await api.createReservation(draft);
        setPedidoAtual({ ...reservation, tipoContratacao: 'RESERVAR', status: reservation.status || 'RESERVADO', pagamentoDemo: false });
        setPedidos((prev) => [reservation, ...prev.filter((item) => String(item.id) !== String(reservation.id))]);
        setCarrinho([]);
        navegarPara('confirmacao');
        carregarPedidos().catch(() => {});
        api.getVehicles().then((list) => { if (Array.isArray(list)) setVeiculos(list); }).catch(() => {});
      } catch (error) {
        Alert.alert('Não foi possível reservar', error.message || 'Verifique o período e tente novamente.');
      }
      return;
    }

    setPedidoAtual(draft);
    navegarPara('pagamento');
  };

  const processarPagamento = async (draft) => {
    // Cria a reserva apenas uma vez. Se o checkout falhar, a mesma reserva pode ser retomada.
    let reservation = draft;
    if (!reservation.id) {
      reservation = await api.createReservation(draft);
    }
    setPedidoAtual(reservation);
    setPedidos((prev) => [reservation, ...prev.filter((item) => String(item.id) !== String(reservation.id))]);

    const metodoPagamento = draft.metodoPagamento || 'PIX';

    // Pix e cartões são somente demonstrações acadêmicas. Nenhum dado de cartão
    // é passado para esta função, enviado ao servidor ou armazenado.
    if (['PIX', 'CREDIT_CARD', 'DEBIT_CARD'].includes(metodoPagamento)) {
      const demo = await api.createDemoPayment({
        reservaId: reservation.id,
        metodoPagamento,
      });
      const updated = {
        ...reservation,
        status: demo.reservaStatus || 'ALUGADO',
        statusVeiculo: demo.statusVeiculo || 'ALUGADO',
        tipoContratacao: 'ALUGAR',
        metodoPagamento,
        pagamentoId: demo.pagamentoId || demo.id,
        pagamentoDemo: true,
        demonstracao: true,
        statusPagamento: 'DEMONSTRACAO',
        referenciaDemonstracao: demo.referencia || `STREETCAR-DEMO-${reservation.id}`,
      };
      setPedidoAtual(updated);
      setPedidos((prev) => [updated, ...prev.filter((item) => String(item.id) !== String(updated.id))]);
      setCarrinho([]);
      navegarPara('confirmacao');
      return updated;
    }

    // Checkout Pro oficial: o token do Mercado Pago permanece somente no backend Java.
    const payment = await api.createPaymentPreference({
      reservaId: reservation.id,
      metodoPagamento: 'CHECKOUT',
    });
    const checkoutUrl = payment.initPoint || payment.init_point || payment.sandboxInitPoint;
    const updated = {
      ...reservation,
      status: 'AGUARDANDO_PAGAMENTO',
      statusPagamento: payment.status || 'PENDING',
      metodoPagamento: 'CHECKOUT',
      pagamentoId: payment.pagamentoId || payment.id,
      preferenceId: payment.preferenceId,
      checkoutUrl,
      pagamentoDemo: false,
    };

    if (!updated.checkoutUrl) {
      throw new Error('O backend não retornou init_point/sandbox_init_point do Mercado Pago. Confira o Access Token de teste e os logs do servidor.');
    }

    pedidoAtualRef.current = updated;
    setPedidoAtual(updated);
    setPedidos((prev) => [updated, ...prev.filter((item) => String(item.id) !== String(updated.id))]);
    setCarrinho([]);

    // Abre o Checkout Pro fora do app. Ao concluir, back_urls devolve ao
    // deep link configurado e a tela de confirmação consulta o status real.
    try {
      await Linking.openURL(updated.checkoutUrl);
    } catch (error) {
      throw new Error(`A preferência foi criada, mas não foi possível abrir o Checkout Pro: ${error.message || 'verifique o navegador do aparelho'}. Use "Abrir checkout do Mercado Pago" na confirmação para tentar novamente.`);
    }
    navegarPara('confirmacao');
    return updated;
  };

  const atualizarStatusPagamento = async (order, providerPaymentId) => {
    if (!order?.pagamentoId) {
      await carregarPedidos();
      return;
    }
    const result = await api.getPaymentStatus(order.pagamentoId, providerPaymentId);
    const providerStatus = String(result.status || 'PENDING').toUpperCase();
    const reservationStatus = String(result.reservaStatus || '').toUpperCase();
    const status = reservationStatus || (providerStatus === 'APPROVED' ? 'ALUGADO'
      : providerStatus === 'REJECTED' ? 'RECUSADO'
        : providerStatus === 'CANCELLED' ? 'CANCELADO' : 'AGUARDANDO_PAGAMENTO');
    const updated = {
      ...order,
      status,
      statusVeiculo: status === 'ALUGADO' ? 'ALUGADO' : status === 'RESERVADO' || status === 'AGUARDANDO_PAGAMENTO' ? 'RESERVADO' : 'DISPONIVEL',
      statusPagamento: providerStatus,
      providerPaymentId: result.providerPaymentId || providerPaymentId || order.providerPaymentId,
    };
    pedidoAtualRef.current = updated;
    setPedidoAtual(updated);
    setPedidos((prev) => [updated, ...prev.filter((item) => String(item.id) !== String(updated.id))]);
    await carregarPedidos();
    try {
      const latestVehicles = await api.getVehicles();
      if (Array.isArray(latestVehicles)) setVeiculos(latestVehicles);
    } catch { /* manter o catálogo em memória se a atualização falhar */ }
    return updated;
  };

  const abrirCheckout = async (url) => {
    if (!url) throw new Error('O endereço do Checkout Pro não está disponível.');
    await Linking.openURL(url);
  };

  const cancelarReservaCliente = async (id) => {
    await api.cancelReservation(id);
    await carregarPedidos();
    try {
      const latestVehicles = await api.getVehicles();
      if (Array.isArray(latestVehicles)) setVeiculos(latestVehicles);
    } catch { /* atualização do catálogo não deve invalidar o cancelamento já efetuado */ }
  };

  const criarVeiculo = async (vehicle) => {
    const saved = await api.createVehicle(vehicle);
    setVeiculos((prev) => [...prev, saved]);
  };
  const atualizarVeiculo = async (id, vehicle) => {
    const saved = await api.updateVehicle(id, vehicle);
    setVeiculos((prev) => prev.map((item) => String(item.id) === String(id) ? saved : item));
  };
  const excluirVeiculo = async (id) => {
    await api.deleteVehicle(id);
    setVeiculos((prev) => prev.filter((item) => String(item.id) !== String(id)));
  };
  const atualizarUsuario = (user) => {
    if (!user) { setAuthToken(null); setUsuarioLogado(null); setPedidos([]); setCarrinho([]); pedidoAtualRef.current = null; setPedidoAtual(null); navegarPara('login'); return; }
    setUsuarioLogado(user);
  };

  const exportarDados = async () => {
    const data = await api.getExport();
    return shareJson(data, 'StreetCar - Exportação JSON');
  };

  const atualizarClienteAdmin = async (id, data) => {
    const updated = await api.updateAdminUser(id, data);
    setUsuariosAdmin((prev) => prev.map((user) => String(user.id) === String(id) ? updated : user));
  };
  const inativarClienteAdmin = async (id) => {
    const updated = await api.deactivateAdminUser(id);
    setUsuariosAdmin((prev) => prev.map((user) => String(user.id) === String(id) ? updated : user));
  };
  const cancelarReservaAdmin = async (id) => {
    await api.cancelReservation(id);
    const refreshed = await api.getAdminReservations();
    setReservasAdmin(Array.isArray(refreshed) ? refreshed : []);
    setPedidos(Array.isArray(refreshed) ? refreshed : []);
  };

  const carregarGestaoAdmin = async () => {
    const [users, reservations] = await Promise.all([api.getAdminUsers(), api.getAdminReservations()]);
    setUsuariosAdmin(Array.isArray(users) ? users : []);
    setReservasAdmin(Array.isArray(reservations) ? reservations : []);
        setPedidos(Array.isArray(reservations) ? reservations : []);
    navegarPara('adminGestao');
  };

  return <View style={styles.container}>
    {telaAtual === 'login' && <Login mudarTela={navegarPara} onLogin={loginConcluido} />}
    {telaAtual === 'cadastro' && <Cadastro mudarTela={navegarPara} />}
    {telaAtual === 'home' && <HomeCliente mudarTela={navegarPara} setProdutoSelecionado={(product) => setPedidoAtual(product)} carrinhoCount={carrinho.length} veiculos={veiculos} />}
    {telaAtual === 'detalhes' && <DetalhesProduto mudarTela={navegarPara} telaAnterior={telaAnterior} produto={pedidoAtual} adicionarAoCarrinho={adicionarAoCarrinho} />}
    {telaAtual === 'carrinho' && <Carrinho mudarTela={navegarPara} carrinho={carrinho} alterarDias={alterarDias} removerDoCarrinho={removerDoCarrinho} finalizarPedido={prepararPedido} />}
    {telaAtual === 'pagamento' && <Pagamento mudarTela={navegarPara} pedido={pedidoAtual} onConfirmarPagamento={processarPagamento} />}
    {telaAtual === 'confirmacao' && <Confirmacao mudarTela={navegarPara} pedido={pedidoAtual} atualizarStatus={atualizarStatusPagamento} abrirCheckout={abrirCheckout} />}
    {telaAtual === 'pedidos' && <MeusPedidos mudarTela={navegarPara} pedidos={pedidos} carregando={pedidosLoading} erro={pedidosErro} atualizar={carregarPedidos} cancelarReserva={cancelarReservaCliente} />}
    {telaAtual === 'perfil' && <Perfil mudarTela={navegarPara} usuarioLogado={usuarioLogado} atualizarUsuario={atualizarUsuario} />}
    {telaAtual === 'admin' && <AdminVeiculos mudarTela={navegarPara} veiculos={veiculos} criarVeiculo={criarVeiculo} atualizarVeiculo={atualizarVeiculo} excluirVeiculo={excluirVeiculo} exportarDados={exportarDados} abrirGestao={carregarGestaoAdmin} onLogout={() => atualizarUsuario(null)} />}
    {telaAtual === 'adminGestao' && <AdminGestao mudarTela={navegarPara} usuarios={usuariosAdmin} reservas={reservasAdmin} atualizarCliente={atualizarClienteAdmin} inativarCliente={inativarClienteAdmin} cancelarReserva={cancelarReservaAdmin} />}
    {telaAtual === 'dashboard' && <DashboardScreen mudarTela={navegarPara} veiculos={veiculos} pedidos={pedidos} exportarDados={exportarDados} />}
    {telaAtual === 'contato' && <Contato mudarTela={navegarPara} />}
  </View>;
}
const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: '#16181f', justifyContent: 'center', alignItems: 'center' } });
