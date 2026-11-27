# STREETCAR — correção do Checkout Pro e retorno à confirmação

## Por que a opção Mercado Pago podia parecer não fazer nada

A integração depende de `MERCADOPAGO_ACCESS_TOKEN` no processo Java. No pacote, o valor padrão dessa variável é vazio; `.env.example` é somente um modelo e não é carregado automaticamente pelo Spring Boot. Sem o token, `POST /api/pagamentos/preferencia` retorna HTTP 503 antes de criar uma preferência. O aplicativo agora exibe essa resposta em um aviso dentro da tela de pagamento, além do alerta nativo.

## Fluxo atualizado

1. O app cria/recupera a reserva e chama `POST /api/pagamentos/preferencia`.
2. O backend cria a preferência na API oficial `https://api.mercadopago.com/checkout/preferences`, usando o Access Token somente no servidor.
3. O backend escolhe `sandbox_init_point` para tokens `TEST-...` e devolve `initPoint`.
4. O app abre o Checkout Pro no navegador do dispositivo.
5. Ao retornar pelo deep link `streetcar://checkout/return`, o app abre a tela Confirmação e consulta o status no backend.
6. A tela de confirmação também consulta automaticamente o status ao retornar do navegador e oferece os botões para abrir o checkout novamente e consultar manualmente.
7. Se o webhook ainda não chegou, o backend pesquisa `/v1/payments/search` pela `external_reference` da reserva, comparando referência, ID da preferência, valor e moeda BRL antes de atualizar o pagamento e a reserva.

## Configuração obrigatória no PowerShell

Execute no mesmo terminal em que o backend será iniciado:

```powershell
$env:MERCADOPAGO_ACCESS_TOKEN="TEST-SEU_ACCESS_TOKEN_DE_TESTE"
npm run api
```

Para retorno automático em build nativo, o app já declara o esquema `streetcar` e o caminho `streetcar://checkout/return`. No Expo Go, configure as três URLs de retorno com o deep link `exp://.../--/checkout/return` exibido pelo Metro:

```powershell
$env:MERCADOPAGO_SUCCESS_URL="exp://SEU_IP:8081/--/checkout/return?result=success"
$env:MERCADOPAGO_FAILURE_URL="exp://SEU_IP:8081/--/checkout/return?result=failure"
$env:MERCADOPAGO_PENDING_URL="exp://SEU_IP:8081/--/checkout/return?result=pending"
```

O backend envia essas URLs como `back_urls` com `auto_return=approved`. Não use `localhost` nas URLs de retorno. Para receber atualização mesmo quando o cliente não voltar ao app, configure também um webhook HTTPS público e o segredo da assinatura no ambiente do backend.

## Rotas adicionadas/ajustadas

- `GET /api/reservas/{id}`: consulta a reserva do titular ou do administrador.
- `GET /api/pagamentos/reserva/{reservationId}`: consulta o pagamento Checkout Pro mais recente da reserva e, quando possível, sincroniza seu estado com o Mercado Pago.
- `GET /api/pagamentos/{id}?providerPaymentId=...`: permite validar o `payment_id` recebido no deep link.
- `GET /api/pagamentos/{id}` sem parâmetro: consulta o provedor pelo ID armazenado ou pesquisa pela referência externa da reserva.

## Segurança e limite do ambiente demonstrativo

O status retornado pelo navegador não é considerado prova de pagamento. O backend consulta o Mercado Pago e só atualiza o registro quando referência externa, preferência (quando retornada), valor e moeda conferem. O QR Pix demonstrativo e os campos de cartão de demonstração continuam sem cobrança real e não são enviados ao backend.
