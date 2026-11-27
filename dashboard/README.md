# Dashboard StreetCar — Java

O dashboard foi migrado de Python para Java Swing. Ele lê a exportação JSON gerada no aplicativo/API e apresenta:

- total de veículos cadastrados e disponíveis;
- quantidade de reservas/pedidos;
- valor total das reservas;
- gráfico de reservas por status;
- tabela com identificador, situação e valor de cada reserva.

## Como gerar o JSON

Entre no aplicativo com o usuário administrador, abra Dashboard e use **Gerar dados JSON**. Compartilhe o conteúdo e salve-o como `dashboard/exportacao.json` na pasta raiz do projeto. O JSON deve conter `veiculos`, `reservas` e `usuarios`. A exportação usada pelo dashboard não inclui nome, e-mail, telefone, CPF, CNH, senha ou token dos clientes.

## Como executar

Na pasta raiz do projeto:

```bash
mvn -f backend/pom.xml -DskipTests compile exec:java -Dexec.mainClass=com.streetcar.api.dashboard.DashboardApp
```

Também é possível passar outro caminho:

```bash
mvn -f backend/pom.xml -DskipTests compile exec:java -Dexec.mainClass=com.streetcar.api.dashboard.DashboardApp -Dexec.args="C:/dados/exportacao.json"
```

Requer Java 17 e Maven. O dashboard usa Swing e Jackson incluído no projeto Maven.
