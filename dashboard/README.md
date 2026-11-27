# Dashboard StreetCar — Java

O dashboard foi migrado de Python para Java Swing. Ele lê a exportação JSON gerada no aplicativo/API e apresenta:

- Total de veículos cadastrados e disponíveis;
- Quantidade de reservas/pedidos;
- Valor total das reservas;
- Gráfico de reservas por status;
- Tabela com identificador, situação e valor de cada reserva.

## 1. Requisitos necessários

Antes de executar o dashboard, verifique se você possui:

- Java 17 ou superior;
- Apache Maven;
- Projeto StreetCar configurado;
- Arquivo JSON exportado pelo aplicativo.

Para verificar a instalação, abra o PowerShell e execute:

```powershell
java -version
```

Depois:

```powershell
mvn -version
```

Os dois comandos devem apresentar as respectivas versões instaladas.

## 2. Acessar a pasta do projeto

Abra o PowerShell e entre na pasta principal do StreetCar.

Exemplo:

```powershell
cd "C:\Users\NITRO V15\Downloads\STREETCAR-main"
```

Atenção: o terminal precisa estar na raiz do projeto, onde estão as pastas `backend`, `mobile` e `dashboard`.

## 3. Gerar o arquivo JSON

Para gerar os dados que serão apresentados no dashboard:

1. Abra o aplicativo StreetCar.
2. Entre com um usuário administrador.
3. Acesse a opção **Dashboard**.
4. Clique em **Gerar dados JSON**.
5. Copie ou salve o conteúdo exportado.

O arquivo JSON deve conter as seguintes estruturas:

- `veiculos`;
- `reservas`;
- `usuarios`.

A exportação utilizada pelo dashboard não inclui nome, e-mail, telefone, CPF, CNH, senha ou token dos clientes.

## 4. Salvar o arquivo JSON

Na raiz do projeto, o arquivo deve ficar dentro da pasta `dashboard`, com o nome `exportacao.json`.

A estrutura esperada é:

```text
STREETCAR-main/
│
├── backend/
│
├── mobile/
│
├── dashboard/
│   └── exportacao.json
│
└── README.md
```

Caso a pasta `dashboard` ainda não exista, crie-a pelo PowerShell:

```powershell
New-Item -ItemType Directory -Force .\dashboard
```

Para abrir o arquivo e inserir o conteúdo JSON exportado:

```powershell
notepad .\dashboard\exportacao.json
```

Cole o conteúdo exportado pelo aplicativo e salve o arquivo.

**Importante:** utilize o JSON real gerado pelo aplicativo. Não crie um arquivo vazio.

## 5. Verificar se o arquivo existe

Antes de executar o dashboard, confirme se o arquivo está no local correto:

```powershell
Test-Path .\dashboard\exportacao.json
```

O resultado esperado é:

```text
True
```

Caso apareça `False`, verifique se o arquivo foi salvo na pasta correta e se o nome está escrito exatamente como `exportacao.json`.

## 6. Executar o Dashboard StreetCar

Com o PowerShell aberto na raiz do projeto e o JSON salvo corretamente, execute os comandos abaixo:

**Primeiro comando:**

```powershell
$json = (Resolve-Path .\dashboard\exportacao.json).Path
```

**Segundo comando:**

```powershell
$jsonArgs = '"' + $json + '"'
```

**Terceiro comando:**

```powershell
mvn -f .\backend\pom.xml -DskipTests "-Dexec.mainClass=com.streetcar.api.dashboard.DashboardApp" "-Dexec.args=$jsonArgs" compile exec:java
```

O Maven irá compilar e executar a classe Java responsável pelo dashboard.

Após a execução, a janela do Dashboard StreetCar será aberta.

## 7. Utilizar outro arquivo JSON

Também é possível executar o dashboard utilizando um arquivo JSON localizado em outro diretório.

Exemplo:

```powershell
$json = (Resolve-Path "C:\dados\exportacao.json").Path
```

```powershell
$jsonArgs = '"' + $json + '"'
```

Depois execute:

```powershell
mvn -f .\backend\pom.xml -DskipTests "-Dexec.mainClass=com.streetcar.api.dashboard.DashboardApp" "-Dexec.args=$jsonArgs" compile exec:java
```

## 8. Como executar novamente

Nas próximas execuções, não é necessário repetir a instalação do Java ou Maven.

Basta:

1. Abrir o PowerShell;
2. Acessar a pasta raiz do StreetCar;
3. Verificar se existe `dashboard/exportacao.json`;
4. Executar os três comandos apresentados na seção 6.

Para visualizar informações atualizadas, gere uma nova exportação JSON pelo aplicativo antes de abrir o dashboard.

## 9. Tecnologias utilizadas

- Java 17;
- Java Swing;
- Apache Maven;
- Jackson para leitura e interpretação do JSON.

O dashboard utiliza Java Swing para a interface gráfica e Jackson para processar os dados exportados pelo sistema StreetCar.