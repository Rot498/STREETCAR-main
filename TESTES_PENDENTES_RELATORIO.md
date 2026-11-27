# STREETCAR — Relatório de testes disponíveis nesta revisão

Data: 26/11/2026
Versão-base: `STREETCAR-PI-IV-Java-checkout-retorno-corrigido.zip`

## Correção encontrada durante a auditoria

O `App.js` importava `./data/vehicles`, mas a pasta/arquivo não existia no ZIP. Isso impede o Metro/Babel de resolver o módulo e bloqueia a compilação do aplicativo antes de qualquer teste visual. Foi criado `data/vehicles.js` com lista inicial vazia. O catálogo continua sendo alimentado pela API Java; não foram criados IDs locais fictícios que pudessem ser enviados como veículos inexistentes no H2.

Também foi criado `tests/imports.test.js` e o comando `npm test` foi atualizado para executar a verificação de imports locais antes dos testes Maven.

## Resultados executados neste ambiente

| Verificação | Resultado | Evidência/limite |
|---|---|---|
| Testes unitários JavaScript | PASSOU | `node tests/unit.test.js` — 5/5 |
| Resolução de imports locais | PASSOU | `node tests/imports.test.js` — 23 arquivos; nenhum import local ausente |
| Telas principais do app | PASSOU | As 12 telas obrigatórias verificadas pelo teste de imports existem |
| `app.json` e `package-lock.json` | PASSOU | JSON parseado com sucesso |
| `backend/pom.xml` | PASSOU | XML parseado com sucesso |
| Integridade do ZIP | PASSOU | Arquivo validado após compactação |
| Compilação/testes JUnit Maven nesta máquina | NÃO EXECUTADO | Maven não está instalado neste ambiente de execução (`mvn: not found`) |
| Inicialização local do backend | NÃO EXECUTADO aqui | O log enviado anteriormente pelo usuário mostrou Spring Boot/Tomcat iniciados na porta 8080 e conexão H2 bem-sucedida na versão H2 corrigida; esta revisão de checkout não foi iniciada aqui |
| Endpoints REST com requisições reais | NÃO EXECUTADO aqui | Não há backend iniciado/acessível neste ambiente de execução |
| Expo/Metro e telas em aparelho | NÃO EXECUTADO | Instalação do npm não terminou neste ambiente por indisponibilidade de rede; precisa ser validado no Windows/Expo Go |
| Mercado Pago Sandbox | NÃO EXECUTADO | Depende de Access Token de teste do titular, URLs de retorno válidas e fluxo no dispositivo |
| Webhook Mercado Pago | NÃO EXECUTADO | Depende de endpoint HTTPS público e segredo do webhook |
| Persistência H2 após reinício | NÃO EXECUTADO nesta revisão | Requer gravação real, parada e reinício do backend |
| E2E Android/iOS | NÃO EXECUTADO | Requer dispositivo/emulador e execução assistida |

## Comandos para executar no Windows

Na raiz `STREETCAR-main`:

```powershell
node tests/unit.test.js
node tests/imports.test.js
mvn -f backend/pom.xml test
```

Para iniciar a API:

```powershell
npm run api
```

Em outro terminal, para iniciar o app:

```powershell
npx expo start -c
```

Teste de saúde da API:

```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

## Testes externos que exigem configuração do grupo

1. **Mercado Pago:** definir `MERCADOPAGO_ACCESS_TOKEN` de teste no mesmo PowerShell usado para iniciar a API. Nunca inserir o token no app ou no repositório.
2. **Retorno ao app:** no Expo Go, configurar `MERCADOPAGO_SUCCESS_URL`, `MERCADOPAGO_FAILURE_URL` e `MERCADOPAGO_PENDING_URL` com o endereço `exp://IP_DO_PC:PORTA_METRO/--/checkout/return?...` exibido pelo Metro.
3. **Webhook:** configurar uma URL HTTPS acessível externamente e a chave secreta correspondente no backend e no painel do Mercado Pago.
4. **Dispositivos:** testar Android e iOS/Expo Go, conforme o roteiro acadêmico.

## Conclusão

Os testes unitários JavaScript e a auditoria de imports/configurações passaram. Foi corrigido um bloqueio real de bundling (import de `./data/vehicles` sem arquivo). Não é correto declarar o projeto integralmente homologado: os testes Maven/JUnit, execução do Expo, chamadas REST integradas, pagamento Sandbox/webhook e E2E em dispositivos permanecem pendentes porque exigem Maven, backend executando, credenciais e/ou aparelho que não estão disponíveis neste ambiente.
