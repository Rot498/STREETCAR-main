# Status de veículos e fluxo de contratação

## Modalidades disponíveis no aplicativo

- **Alugar agora (`ALUGAR`)**: cria uma reserva com status `AGUARDANDO_PAGAMENTO`. Enquanto o provedor não confirma o pagamento, o status operacional do veículo fica `RESERVADO`. Quando o Mercado Pago confirma `APPROVED`, a reserva e o veículo passam para `ALUGADO`.
- **Apenas reservar (`RESERVAR`)**: cria uma reserva diretamente com status `RESERVADO`, sem gerar preferência nem cobrar pagamento. O cliente pode cancelar enquanto a reserva não tiver sido convertida em locação paga.

## Estados operacionais do veículo

| Estado | Significado |
|---|---|
| `DISPONIVEL` | Ativo no catálogo e sem contratação ativa no estado operacional atual. |
| `RESERVADO` | Existe uma reserva ativa ou um pagamento de locação aguardando confirmação. |
| `ALUGADO` | O pagamento foi aprovado pelo Mercado Pago ou foi registrada uma locação demonstrativa. |
| `INATIVO` | Veículo desativado pelo administrador. |

O estado operacional fica salvo na coluna `veiculos.status_operacional`. O `spring.jpa.hibernate.ddl-auto=update` adiciona a coluna ao H2 em arquivo na inicialização.

## Cancelamento e disponibilidade por período

A tela **Minhas reservas** exibe o estado da contratação e do veículo, permite filtrar reservadas/alugadas/pendentes/canceladas e oferece cancelamento para reservas não pagas. Ao cancelar, o backend recalcula a situação operacional a partir das demais reservas ativas do veículo. O backend também impede sobreposição de períodos.

## Pagamento e integridade do estado

- Somente o status `APPROVED` consultado e validado na API do Mercado Pago transforma uma locação real em `ALUGADO`.
- Eventos de webhook/consulta fora de ordem não rebaixam uma locação já aprovada para pendente ou recusada.
- Se uma aprovação chegar depois de uma reserva cancelada, ela fica marcada `PAGAMENTO_APROVADO_APOS_CANCELAMENTO` e não reativa automaticamente o veículo.
- Pix e cartão exibidos como demonstração no aplicativo não fazem cobrança. Para a apresentação, o status `ALUGADO` é marcado com `demonstracao=true` e a API retorna `cobrancaRealizada=false`.

## Teste de integração incluído

`AuthAndCrudIntegrationTest.reservationOnlyMarksVehicleReservedAndPaidRentalMarksItRented` cobre: criar reserva sem pagamento, conferir veículo `RESERVADO`, cancelar e liberar, criar locação, registrar pagamento demonstrativo e conferir veículo `ALUGADO`. Execute com `mvn -f backend/pom.xml test` na pasta do projeto. A aprovação de um pagamento real ainda exige credenciais válidas do Mercado Pago Sandbox e teste do retorno/webhook.
