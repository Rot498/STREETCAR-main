# Correção de inicialização do H2

O log enviado pela equipe mostra que Java 17 e Spring Boot compilaram os 27 arquivos principais e os 2 arquivos de teste. A inicialização falhou ao abrir o banco H2, com a mensagem `Feature not supported: AUTO_SERVER=TRUE && DB_CLOSE_ON_EXIT=FALSE` (H2 2.2.224).

A configuração foi simplificada para usar H2 persistente em arquivo:

```properties
spring.datasource.url=${DB_URL:jdbc:h2:file:./backend/data/streetcardb}
```

`AUTO_SERVER=TRUE` não é necessário para este projeto, que inicia uma única instância Spring Boot e disponibiliza o console H2 dentro do mesmo processo. A remoção das duas opções evita a combinação rejeitada pelo H2. O banco continua sendo gravado no arquivo `backend/data/streetcardb.mv.db`.

Para iniciar, execute a partir da pasta `STREETCAR-main`:

```powershell
npm run api
```

Depois valide `http://localhost:8080/api/health`. Esta correção trata especificamente o erro do H2 indicado no log; testes de endpoints, persistência após reinício, autenticação, Mercado Pago e fluxo mobile ainda devem ser executados no ambiente da equipe.
