# Checklist E2E manual — STREETCAR

Marque cada cenário como Passou / Falhou / Não testado e registre data, responsável e captura de tela.

1. [ ] Backend Java inicia e `GET /api/health` retorna status ok.
2. [ ] Cliente cria conta; após sucesso é enviado diretamente à tela de login.
3. [ ] E-mail duplicado é recusado com mensagem compreensível.
4. [ ] Cliente faz login e recebe sessão JWT.
5. [ ] Catálogo carrega veículos a partir da API Java.
6. [ ] Busca e filtros exibem resultados e estado vazio.
7. [ ] Detalhes mostram veículo e permitem selecionar retirada/devolução.
8. [ ] Período inválido é bloqueado.
9. [ ] Dois veículos são adicionados ao carrinho e o total é conferido.
10. [ ] Alterar diárias e remover itens recalcula o carrinho.
11. [ ] Carrinho segue para a tela de forma de pagamento.
12. [ ] Pix, crédito, débito e escolha no Checkout Pro podem ser selecionados; a opção ativa fica visualmente marcada.
13. [ ] Alterar a forma depois de uma tentativa atualiza a preferência do mesmo pagamento/reserva.
14. [ ] Sem token Mercado Pago, o app informa a configuração pendente, mantém a reserva salva e não marca como paga.
15. [ ] Com credenciais sandbox, o Checkout Pro abre e respeita os tipos de pagamento configurados.
16. [ ] Webhook atualiza a reserva e o status de pagamento.
17. [ ] Minhas reservas atualiza ao abrir e ao puxar a lista para baixo; exibe períodos, itens, valor e status.
18. [ ] Cliente consegue cancelar uma reserva ainda não paga e a lista reflete o novo status.
19. [ ] ADMIN cria, consulta, edita e exclui/inativa veículo.
20. [ ] CLIENTE recebe 403 ao tentar acessar rota ADMIN.
21. [ ] ADMIN consulta clientes e reservas.
22. [ ] Dados continuam no H2 após reiniciar o backend.
23. [ ] App exporta JSON sem senha/token.
24. [ ] Dashboard Java abre com o JSON exportado e exibe indicadores.
25. [ ] Fluxo completo é executado em Android e iOS/Expo Go.


## Pagamento e cancelamento — novos cenários

- [ ] Selecionar Pix e confirmar que o QR aparece com aviso de fictício/não pagável.
- [ ] Confirmar Pix demonstrativo sem transferência e validar status `DEMONSTRACAO` (não aprovado).
- [ ] Selecionar cartão de crédito e confirmar que os campos aparecem e nenhum deles é obrigatório.
- [ ] Enviar demonstração de cartão com campos vazios; confirmar que nenhum dado de cartão é salvo/enviado.
- [ ] Selecionar Mercado Pago; com token de teste, verificar que abre o `sandbox_init_point` retornado pela API.
- [ ] Confirmar que o webhook Mercado Pago é recebido via HTTPS e a assinatura é validada antes de atualizar o status.
- [ ] Abrir Minhas reservas, filtrar pendentes e cancelar uma reserva própria.
- [ ] Confirmar que reserva cancelada muda para `CANCELADA` e não pode iniciar nova preferência de pagamento.
- [ ] Tentar cancelar reserva aprovada e confirmar resposta de conflito orientando atendimento.


## E2E adicional — Mercado Pago e retorno ao app

- [ ] Configurar `MERCADOPAGO_ACCESS_TOKEN` de teste no mesmo PowerShell que inicia `npm run api`.
- [ ] Conferir que a tela de pagamento mostra uma mensagem clara quando o token estiver ausente/inválido.
- [ ] Com token válido, confirmar a criação de preferência e receber `initPoint`/`sandbox_init_point`.
- [ ] Abrir o Checkout Pro no navegador do celular.
- [ ] Concluir um pagamento de teste e verificar o retorno ao deep link `checkout/return`.
- [ ] Confirmar que o app abre a tela Confirmação do pagamento e consulta o status atualizado.
- [ ] Confirmar que pagamentos pendentes/recusados não são exibidos como aprovados.
- [ ] Conferir a reserva atualizada em Minhas reservas.
- [ ] Validar webhook HTTPS no painel do Mercado Pago; não considerar o webhook validado apenas por teste local.

Observação: no Expo Go, configurar `MERCADOPAGO_SUCCESS_URL`, `MERCADOPAGO_FAILURE_URL` e `MERCADOPAGO_PENDING_URL` com o endereço `exp://.../--/checkout/return` exibido pelo Metro. Em build nativo, usar o esquema `streetcar://checkout/return`.


## E2E — ciclo de reserva e estado do veículo

- [ ] Na tela de detalhes, escolher **Apenas reservar** e confirmar no carrinho.
- [ ] Finalizar sem abrir Mercado Pago; em Minhas reservas deve aparecer `RESERVADO` / “Carro reservado”.
- [ ] Consultar `GET /api/veiculos/{id}` e confirmar `status: RESERVADO`.
- [ ] Cancelar a reserva; confirmar `CANCELADA` e que o veículo é liberado (`DISPONIVEL`, se não houver outra reserva ativa).
- [ ] Escolher **Alugar agora**; antes da aprovação, confirmar reserva `AGUARDANDO_PAGAMENTO` e veículo `RESERVADO`.
- [ ] Após pagamento real aprovado no Mercado Pago (`APPROVED`), confirmar reserva/veículo `ALUGADO` em Minhas reservas e na consulta do veículo.
- [ ] Com Pix/cartão demonstrativo, confirmar que a interface identifica a simulação, que `demonstracao=true` e `cobrancaRealizada=false`; não registrar como cobrança real.
- [ ] Confirmar que reservas já alugadas não exibem opção de cancelamento comum; cancelamento de locação paga fica a cargo do atendimento.
- [ ] Cancelar uma reserva de um veículo que tenha outra reserva ativa e conferir que o status do veículo permanece `RESERVADO` ou `ALUGADO`, conforme a outra contratação.
