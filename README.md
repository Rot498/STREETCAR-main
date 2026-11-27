# STREETCAR — Projeto Integrador IV

Aplicativo mobile de locação de veículos em React Native + Expo, backend Java 17/Spring Boot com H2 em arquivo e dashboard desktop Java Swing.

> **Nota sobre o roteiro acadêmico:** o roteiro PI IV enviado prevê expressamente um Dashboard em Python. Esta versão atende à solicitação do grupo de substituir Python por Java, mas essa escolha pode divergir do critério literal de avaliação. Confirmem com o professor antes da entrega final.

## Tecnologias

- Mobile: React Native + Expo SDK 54.
- Backend: Java 17, Spring Boot 3, Spring Security, JWT e API REST.
- Banco: H2 persistido em arquivo, com JPA/Hibernate.
- Pagamento: Mercado Pago Checkout Pro, preferência criada no backend e atualização de status por webhook.
- Dashboard: Java Swing + Jackson, lendo JSON exportado pelo aplicativo/API.
- Testes: testes Java/JUnit e verificações unitárias JavaScript.

## Requisitos locais

- Node.js 20 ou superior e npm.
- Java JDK 17 ou superior.
- Apache Maven 3.9 ou superior.
- VS Code e Expo Go para testar em dispositivo físico.

Verifique:

```bash
node -v
npm -v
java -version
mvn -version
```

## Instalação mobile

Na raiz `STREETCAR-main`:

```bash
npm install
```

### Configurar URL da API

O app usa `http://10.0.2.2:8080/api` no emulador Android e `http://localhost:8080/api` no simulador/web. Para Expo Go em aparelho físico, edite `services/api.js` ou crie `.env` com o IPv4 do computador:

```env
EXPO_PUBLIC_API_URL=http://192.168.0.10:8080/api
```

Use o IPv4 real do computador (`ipconfig` no Windows). Celular e computador devem estar na mesma rede Wi-Fi; permita o Java no Firewall do Windows.

## Iniciar backend Java

Na raiz do projeto:

```bash
npm run api
```

Ou diretamente:

```bash
mvn -f backend/pom.xml spring-boot:run
```

API: `http://localhost:8080/api`  
Health check: `http://localhost:8080/api/health`  
Console H2: `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:file:./backend/data/streetcardb`, usuário `sa`, senha vazia por padrão local).

O banco é criado em `backend/data/streetcardb.mv.db` quando os comandos são executados a partir da raiz do projeto. A URL usa H2 em modo arquivo, sem `AUTO_SERVER`, pois a aplicação executa uma única instância do backend e o console H2 é servido pela própria aplicação. Os dados permanecem após reiniciar o backend. Não apague a pasta `backend/data` se quiser manter os registros. Se definir `DB_URL` no ambiente, use `jdbc:h2:file:./backend/data/streetcardb` sem as opções `AUTO_SERVER=TRUE` e `DB_CLOSE_ON_EXIT=FALSE` combinadas.

### Conta administrativa de demonstração

- E-mail: `admin@streetcar.com`
- Senha: `admin123`

A conta é criada automaticamente no primeiro início do backend. Troque a senha antes de qualquer publicação/uso fora do ambiente acadêmico. O backend bloqueia sessões existentes de contas que o ADMIN desativar. Clientes se cadastram pela tela do aplicativo.

## Iniciar aplicativo Expo

Em outro terminal:

```bash
npm start
```

Escaneie o QR Code pelo Expo Go. Para limpar o cache:

```bash
npx expo start -c
```

## Fluxo do cliente

Cadastro → Login → Catálogo → Detalhes → período de retirada/devolução → Carrinho → Forma de pagamento → Checkout Pro Mercado Pago → Confirmação/status → Minhas reservas/locações → Perfil.

No carrinho é possível remover itens e alterar o período de diárias. A tela de pagamento tem quatro escolhas no padrão de e-commerce:

- **Pix demonstrativo:** mostra um QR visual fictício e uma referência de demonstração. O QR não é válido para pagamento e não gera transferência.
- **Cartão de crédito/débito demonstrativo:** mostra campos opcionais para apresentação. Não é necessário preencher nenhum campo; não use dados reais. Os valores permanecem apenas no estado local da tela e não são enviados à API nem gravados no banco.
- **Mercado Pago:** inicia o Checkout Pro oficial. O backend Java cria a preferência pela API `POST https://api.mercadopago.com/checkout/preferences`, usando Access Token apenas no servidor, recebe `init_point`/`sandbox_init_point` e abre o checkout. A confirmação real depende de consulta do pagamento e webhook assinado.

Os fluxos Pix/cartão demonstrativos gravam somente o método, valor e status `DEMONSTRACAO`; nunca recebem número de cartão, validade ou CVV e nunca realizam cobrança. Para permitir a demonstração acadêmica do fluxo, a reserva/veículo recebem status `ALUGADO` com `demonstracao=true` e `cobrancaRealizada=false`; isso não deve ser descrito como pagamento financeiro aprovado. O backend recalcula o valor com base nos preços cadastrados e valida conflitos de período antes de persistir a reserva.

Na tela de detalhes o cliente escolhe entre **Alugar agora** e **Apenas reservar**. `ALUGAR` cria uma reserva `AGUARDANDO_PAGAMENTO`; durante a espera o veículo fica `RESERVADO`; quando o Mercado Pago confirma `APPROVED`, a reserva e o veículo passam para `ALUGADO`. `RESERVAR` não cria cobrança e grava imediatamente a reserva/veículo como `RESERVADO`. Pix/cartão locais são apenas uma simulação acadêmica: mudam o estado para `ALUGADO` com sinalizador `demonstracao=true`, sem registrar pagamento real. A tela Minhas reservas mostra o status do contrato e do carro, com filtros e cancelamento de reservas ainda não pagas. Ao cancelar, o backend recalcula o status do veículo considerando outras reservas ativas no período. Eventos de pagamento fora de ordem não rebaixam uma locação já aprovada. Se um pagamento real for aprovado depois de uma reserva ter sido cancelada, o backend registra `PAGAMENTO_APROVADO_APOS_CANCELAMENTO` para revisão pelo atendimento.

## Administração

Login com a conta ADMIN → Gerenciar veículos (CRUD) → Clientes e reservas → Dashboard → Exportação JSON. As rotas de escrita de veículos e consulta administrativa são protegidas por JWT e perfil ADMIN no backend.

## Mercado Pago

O checkout real exige `MERCADOPAGO_ACCESS_TOKEN` configurado **no processo do backend Java**. O arquivo `.env.example` é apenas um modelo: o Spring Boot não carrega esse arquivo automaticamente. No PowerShell, defina a variável no mesmo terminal antes de iniciar a API:

```powershell
# Use o Access Token da aba "Credenciais de teste" da aplicação Mercado Pago.
# O Access Token de teste pode começar com APP_USR; não deduza o ambiente pelo prefixo.
$env:MERCADOPAGO_ACCESS_TOKEN="APP_USR-SEU_ACCESS_TOKEN_DE_TESTE"
$env:MERCADOPAGO_SANDBOX="true"
$env:JWT_SECRET="UMA_CHAVE_LONGA_E_UNICA"
npm run api
```

Sem o Access Token, `POST /api/pagamentos/preferencia` devolve HTTP 503 e explica que o checkout está indisponível; a reserva permanece salva como aguardando pagamento e nenhuma cobrança é criada.

Para obter credenciais: acesse Mercado Pago Developers → Suas integrações → selecione/crie a aplicação → Credenciais de teste. Copie o Access Token de teste da conta vendedora. Para concluir a compra no checkout, entre com uma conta compradora de teste; não use suas credenciais pessoais de produção. O Access Token fica apenas no backend Java.

O backend cria a preferência em `POST https://api.mercadopago.com/checkout/preferences` e retorna `initPoint` ao aplicativo. O ambiente é selecionado explicitamente por `MERCADOPAGO_SANDBOX`: `true` exige `sandbox_init_point`; `false` utiliza `init_point`. Isso evita depender do prefixo do Access Token, pois credenciais de teste atuais também podem começar com `APP_USR`. O app abre o endereço no navegador do dispositivo. Depois do retorno, mostra a tela **Confirmação do pagamento**. Essa tela consulta periodicamente `GET /api/pagamentos/{id}`; se o webhook ainda não chegou, o backend pesquisa pagamentos pela `external_reference` da reserva e confere referência, preferência, valor e moeda antes de atualizar o status.

### Retorno para o aplicativo

O `app.json` declara o esquema `streetcar` e o deep link `streetcar://checkout/return`. As URLs padrão enviadas na preferência são:

- `streetcar://checkout/return?result=success`
- `streetcar://checkout/return?result=failure`
- `streetcar://checkout/return?result=pending`

Em um build nativo/de desenvolvimento que tenha o esquema `streetcar` registrado, o Mercado Pago pode devolver o usuário diretamente ao aplicativo. Para testar **no Expo Go**, substitua as URLs no PowerShell pelas URLs Expo do QR Code do Metro (use o IP/porta exibidos no seu computador):

```powershell
$env:MERCADOPAGO_SUCCESS_URL="exp://SEU_IP:8081/--/checkout/return?result=success"
$env:MERCADOPAGO_FAILURE_URL="exp://SEU_IP:8081/--/checkout/return?result=failure"
$env:MERCADOPAGO_PENDING_URL="exp://SEU_IP:8081/--/checkout/return?result=pending"
```

As URLs de retorno mobile devem ser deep links; não use `localhost` nelas. Para que o webhook atualize pagamentos mesmo se o usuário fechar o checkout, publique `MERCADOPAGO_WEBHOOK_URL` em um endpoint HTTPS acessível pelo Mercado Pago e configure o segredo correspondente:

```powershell
$env:MERCADOPAGO_WEBHOOK_URL="https://SEU-ENDPOINT-PUBLICO/api/pagamentos/webhook"
$env:MERCADOPAGO_WEBHOOK_SECRET="SEGREDO_CONFIGURADO_NO_PAINEL_MERCADO_PAGO"
npm run api
```

Nunca coloque Access Token ou segredo no aplicativo mobile ou no GitHub. Sem webhook público, a tela ainda tenta consultar o status ao retornar ao app, mas a confirmação dependerá da disponibilidade da transação na busca do provedor.

## Exportar JSON e executar Dashboard Java

No app, entre como ADMIN → Dashboard → Gerar dados JSON. Compartilhe o conteúdo e salve-o como `dashboard/exportacao.json` na raiz. O arquivo contém dados de `veiculos`, `reservas` e um resumo de `usuarios`; e-mails, telefones, CPF, CNH, senhas e tokens não são exportados.

Execute:

```bash
npm run dashboard
```

O dashboard Java Swing mostra total de veículos, veículos disponíveis, quantidade de reservas, valor total, gráfico por status e tabela de reservas. Também é possível informar outro caminho ao executar a classe `com.streetcar.api.dashboard.DashboardApp`.

## Testes

```bash
npm test
```

O comando executa as verificações unitárias JavaScript, a checagem de imports/telas e os testes JUnit/Spring Boot. A suíte inclui o ciclo de reserva sem pagamento → cancelamento/liberação → locação → pagamento demonstrativo → veículo `ALUGADO`. Os cenários manuais de navegação, CRUD, autorização por perfil, período/disponibilidade, Mercado Pago/webhook e fluxo E2E estão em `tests/e2e-checklist.md` e precisam ser executados no dispositivo com as credenciais do ambiente.

## Endpoints principais

- `POST /api/auth/cadastro`, `POST /api/auth/login`
- `GET /api/veiculos`, `GET /api/veiculos/disponiveis`, `POST/PUT/DELETE /api/veiculos` (escrita ADMIN)
- `GET/PUT /api/usuarios/me`; `GET /api/usuarios` (ADMIN)
- `POST /api/reservas`, `GET /api/reservas/minhas`, `GET /api/reservas` (ADMIN), `PATCH /api/reservas/{id}/cancelar`
- `POST /api/pagamentos/preferencia` (Checkout Pro real), `POST /api/pagamentos/demonstracao` (Pix/cartões fictícios sem cobrança), `GET /api/pagamentos/{id}`, `POST /api/pagamentos/webhook`
- `GET /api/admin/resumo`, `GET /api/admin/exportacao`

## Estrutura

- `App.js`: navegação e fluxo mobile.
- `pagamento.js`: tela de pagamento em padrão e-commerce, QR Pix fictício, campos opcionais de cartão demonstrativo e encaminhamento ao Checkout Pro oficial.
- `backend/`: API Java/Spring Boot, segurança JWT, entidades JPA, H2 e dashboard Java.
- `dashboard/`: instruções e exemplo de JSON anonimizado.
- `services/`: comunicação REST e exportação.
- `tests/`: testes e checklist E2E.
