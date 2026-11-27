# Mercado Pago no STREETCAR (Windows / PowerShell)

## O que precisa estar em execução

Não existe um segundo servidor para "rodar" o Mercado Pago. O backend Spring Boot do STREETCAR chama a API externa do Mercado Pago quando o cliente escolhe Mercado Pago e toca em **Continuar para o Mercado Pago**.

## 1. Obter credenciais de teste

1. Entre em Mercado Pago Developers.
2. Abra **Suas integrações** e selecione ou crie a aplicação do STREETCAR.
3. Abra **Credenciais de teste** e copie o **Access Token** da conta vendedora de teste.
4. Tenha também uma conta compradora de teste para entrar no Checkout Pro.
5. Não use credenciais pessoais de produção para testar. Nunca copie o Access Token para `App.js`, `.env` do Expo ou GitHub.

O Access Token de teste pode começar com `APP_USR`; por isso o StreetCar usa a variável explícita `MERCADOPAGO_SANDBOX=true`, não o prefixo do token, para escolher o link de sandbox.

## 2. Iniciar o backend com o token (PowerShell)

Abra o PowerShell na pasta `STREETCAR-main` e execute no MESMO terminal:

```powershell
$env:MERCADOPAGO_ACCESS_TOKEN="APP_USR-COLE_AQUI_SEU_TOKEN_DE_TESTE"
$env:MERCADOPAGO_SANDBOX="true"
$env:JWT_SECRET="SUA_CHAVE_LONGA_DE_DESENVOLVIMENTO"
npm run api
```

Mantenha esse terminal aberto. O backend deve iniciar na porta `8080`. O token só fica definido nessa janela do PowerShell. Se fechar, defina novamente antes de iniciar a API.

## 3. Iniciar o aplicativo

Em outro terminal, na mesma pasta do projeto:

```powershell
npx expo start -c
```

O celular e o computador precisam estar na mesma rede Wi-Fi. Configure `EXPO_PUBLIC_API_URL` com o IPv4 do computador (porta `8080`) para o app acessar o backend.

## 4. Disparar a chamada ao Mercado Pago

No aplicativo: entre como cliente → escolha um veículo → informe o período → adicione ao carrinho → avance para pagamento → selecione **Mercado Pago** → toque em **Continuar para o Mercado Pago**. Nesse momento o app chama `POST /api/pagamentos/preferencia`; o backend Java chama `https://api.mercadopago.com/checkout/preferences` e abre o `sandbox_init_point` retornado.

Use a conta compradora de teste no checkout. A confirmação da transação é verificada pelo backend; não marque o pagamento como aprovado manualmente.

## 5. Retorno ao app e webhook

Para retorno automático no Expo Go, configure `MERCADOPAGO_SUCCESS_URL`, `MERCADOPAGO_FAILURE_URL` e `MERCADOPAGO_PENDING_URL` com o deep link de desenvolvimento exibido pelo Metro e reinicie o backend após definir as variáveis. Não use `localhost` no deep link.

O webhook exige uma URL pública HTTPS acessível pelo Mercado Pago, mais `MERCADOPAGO_WEBHOOK_SECRET`. Um endereço `localhost` não recebe notificações externas. Para um primeiro teste local, o app pode consultar o status ao voltar do checkout; para validação real de webhook, publique temporariamente o endpoint por um túnel HTTPS e configure a URL/segredo no painel do Mercado Pago.

## 6. Produção

Não use `MERCADOPAGO_SANDBOX=false` nem tokens de produção no teste acadêmico. Em produção, configure credenciais reais apenas em ambiente protegido, HTTPS, webhook validado e política de segurança apropriada.
