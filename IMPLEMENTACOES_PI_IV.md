# STREETCAR — Implementações desta revisão

## Base funcional atualizada

Esta revisão parte do ZIP `STREETCAR-PI-IV-corrigido(1).zip` e inclui mudanças de navegação, pagamento e arquitetura.

### Aplicativo React Native / Expo

- Login e cadastro por chamadas REST; após cadastro bem-sucedido, a navegação vai diretamente para Login.
- Catálogo alimentado pela API, filtros e pesquisa, detalhes do veículo e seleção de datas.
- Carrinho com mais de um veículo, períodos, alteração de diárias, remoção e total apresentado.
- Tela própria de forma de pagamento com Pix, cartão de crédito, cartão de débito e opção de escolha no checkout. A escolha é uma preferência; a disponibilidade e a conclusão ocorrem no checkout do provedor.
- Tela de confirmação com estados pendente, aprovado, recusado e cancelado e consulta manual do status.
- Tela de pagamento com seleção Pix/crédito/débito/Checkout; a opção escolhida é enviada ao backend e usada para filtrar os tipos no Checkout Pro.
- Minhas reservas/locações consulta novamente a API ao abrir, permite atualizar por gesto, mostra estado de carregamento/erro/vazio e permite cancelar reservas ainda não pagas.
- Reservas recém-criadas entram no estado local antes da chamada ao provedor; se a configuração do Mercado Pago falhar, a reserva permanece registrada e pode ser retomada sem duplicação.
- Área ADMIN com CRUD de veículos e consulta de clientes/reservas.
- Exportação JSON sem senhas ou tokens.

### Backend Java

O servidor Node.js que estava no pacote foi substituído por projeto Maven em `backend/`:

- Java 17 e Spring Boot 3.
- Spring Security com JWT e papéis ADMIN/CLIENTE.
- H2 persistido em arquivo e entidades JPA para usuários, veículos, reservas e pagamentos.
- Cadastro/login, catálogo, CRUD administrativo, perfil, reservas, locações, exportação administrativa e endpoints de pagamento.
- Validação de período, cálculo do total no backend e bloqueio básico de conflitos de datas.
- Checkout Pro do Mercado Pago via preferência no backend e consulta de pagamento para processamento de webhook.

### Dashboard Java

- Removido o arquivo Python `dashboard/dashboard.py` e artefatos Python.
- Criado dashboard desktop Java Swing (`DashboardApp`) que lê `dashboard/exportacao.json` e mostra contagem de veículos, disponíveis, reservas, valor total, gráfico por status e tabela de reservas.

> Atenção acadêmica: o roteiro oficial do PI IV fornecido pelo grupo cita expressamente “Dashboard em Python”. A migração para Java foi aplicada conforme solicitação do usuário, mas deve ser validada com o professor porque pode não cumprir literalmente esse item da rubrica.

## O que foi verificado neste ambiente

- Testes unitários JavaScript: executáveis com `node tests/unit.test.js`.
- Integridade e sintaxe JSON de `package.json`, `app.json`, `.env.example` e exemplo JSON: verificáveis localmente.
- A inspeção deste ambiente não tem Maven nem conectividade para baixar dependências. Portanto, o build Spring Boot, testes JUnit, execução Expo visual, Mercado Pago sandbox e fluxo E2E em aparelho **não foram executados aqui**.
- As telas e endpoints foram preparados no código, mas os cenários no checklist `tests/e2e-checklist.md` ainda precisam de execução real no computador/celular da equipe.

## Configurações pendentes para ambiente real

- Instalar Java 17+ e Maven 3.9+ no computador de desenvolvimento.
- Configurar `EXPO_PUBLIC_API_URL` com o IP local quando usar Expo Go em aparelho físico.
- Definir credenciais de teste Mercado Pago e URLs públicas de retorno/webhook no ambiente do backend.
- Demonstrar persistência H2 após reiniciar, autorização ADMIN/CLIENTE, checkout/webhook e E2E em Android/iOS.
