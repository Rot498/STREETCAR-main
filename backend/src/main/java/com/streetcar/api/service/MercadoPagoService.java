package com.streetcar.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.streetcar.api.entity.Pagamento;
import com.streetcar.api.entity.Reserva;
import com.streetcar.api.repository.PagamentoRepository;
import com.streetcar.api.repository.ReservaRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;

@Service
public class MercadoPagoService {
    private final String token, webhookUrl, successUrl, failureUrl, pendingUrl, webhookSecret;
    private final boolean sandboxMode;
    private final PagamentoRepository payments; private final ReservaRepository reservations; private final ObjectMapper mapper; private final ReservaService reservationService;
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(12)).build();
    public MercadoPagoService(@Value("${mercadopago.access-token:}") String token,
                              @Value("${mercadopago.webhook-url:}") String webhookUrl,
                              @Value("${mercadopago.success-url:}") String successUrl,
                              @Value("${mercadopago.failure-url:}") String failureUrl,
                              @Value("${mercadopago.pending-url:}") String pendingUrl,
                              @Value("${mercadopago.webhook-secret:}") String webhookSecret,
                              @Value("${mercadopago.sandbox:true}") boolean sandboxMode,
                              PagamentoRepository payments, ReservaRepository reservations, ObjectMapper mapper, ReservaService reservationService) {
        this.token=token; this.webhookUrl=webhookUrl; this.successUrl=successUrl; this.failureUrl=failureUrl;
        this.pendingUrl=pendingUrl; this.webhookSecret=webhookSecret; this.sandboxMode=sandboxMode;
        this.payments=payments; this.reservations=reservations; this.mapper=mapper; this.reservationService=reservationService;
    }

    @Transactional public Map<String,Object> createPreference(Reserva reservation, String metodoEscolhido) {
        if ("RESERVAR".equalsIgnoreCase(reservation.getTipoContratacao())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Esta contratação foi registrada como reserva sem pagamento. Não é necessário abrir o Mercado Pago.");
        }
        if (token==null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Checkout indisponível: configure MERCADOPAGO_ACCESS_TOKEN no backend. A reserva permanece salva como aguardando pagamento; nenhuma cobrança foi realizada.");
        }

        String currentStatus = reservation.getStatus() == null ? "" : reservation.getStatus().toUpperCase(Locale.ROOT);
        if (List.of("ALUGADO", "APROVADO", "PAGO", "CONFIRMADA").contains(currentStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Esta reserva já foi concluída como ALUGADO e não pode receber outra cobrança.");
        }
        String selected = normalizeMethod(metodoEscolhido);
        var existing = payments.findFirstByReservaIdOrderByIdDesc(reservation.getId());
        Pagamento existingPayment = existing.orElse(null);
        boolean canUpdatePreference = existingPayment != null
                && "PENDING".equalsIgnoreCase(existingPayment.getStatus())
                && existingPayment.getPreferenceId() != null && !existingPayment.getPreferenceId().isBlank()
                && existingPayment.getInitPoint() != null && !existingPayment.getInitPoint().isBlank();

        // Se já existe preferência pendente, atualiza-a com o método selecionado.
        // Isso também corrige preferências antigas, criadas antes dos filtros de método.

        try {
            Map<String,Object> item=Map.of("title","Locação StreetCar - Reserva #"+reservation.getId(),"quantity",1,
                    "unit_price",reservation.getTotal().doubleValue(),"currency_id","BRL");
            Map<String,Object> payload=new LinkedHashMap<>();
            payload.put("items",List.of(item));
            payload.put("external_reference",String.valueOf(reservation.getId()));
            payload.put("statement_descriptor","STREETCAR");
            payload.put("metadata", Map.of("reserva_id", reservation.getId(), "forma_preferida", selected));
            if (reservation.getUsuario() != null && reservation.getUsuario().getEmail() != null
                    && !reservation.getUsuario().getEmail().isBlank()) {
                payload.put("payer", Map.of("email", reservation.getUsuario().getEmail()));
            }
            Map<String,Object> paymentRules = paymentRulesFor(selected);
            if (!paymentRules.isEmpty()) payload.put("payment_methods", paymentRules);
            if (!webhookUrl.isBlank()) payload.put("notification_url",webhookUrl);
            if (!successUrl.isBlank() || !failureUrl.isBlank() || !pendingUrl.isBlank()) {
                Map<String,String> urls=new LinkedHashMap<>();
                if (!successUrl.isBlank()) urls.put("success",successUrl);
                if (!failureUrl.isBlank()) urls.put("failure",failureUrl);
                if (!pendingUrl.isBlank()) urls.put("pending",pendingUrl);
                payload.put("back_urls",urls);
                payload.put("auto_return","approved");
            }

            String endpoint="https://api.mercadopago.com/checkout/preferences"
                    +(canUpdatePreference ? "/"+existingPayment.getPreferenceId() : "");
            HttpRequest.Builder requestBuilder=HttpRequest.newBuilder(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(25))
                    .header("Authorization","Bearer "+token)
                    .header("Content-Type","application/json");
            String json=mapper.writeValueAsString(payload);
            HttpRequest request=canUpdatePreference
                    ? requestBuilder.PUT(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8)).build()
                    : requestBuilder.POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8)).build();
            HttpResponse<String> response=client.send(request,HttpResponse.BodyHandlers.ofString());
            JsonNode data=mapper.readTree(response.body());
            if (response.statusCode()<200 || response.statusCode()>=300) {
                String message=data.path("message").asText("Mercado Pago recusou a configuração da forma de pagamento.");
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Não foi possível configurar "+methodLabel(selected)+" no Mercado Pago: "+message);
            }

            Pagamento payment = existingPayment == null ? new Pagamento() : existingPayment;
            payment.setReserva(reservation);
            payment.setValor(reservation.getTotal());
            payment.setStatus("PENDING");
            payment.setProviderPaymentId(null);
            String preferenceId=data.path("id").asText(payment.getPreferenceId());
            payment.setPreferenceId(preferenceId);
            payment.setMetodoEscolhido(selected);
            // O prefixo do Access Token não identifica de forma confiável o ambiente:
            // credenciais de teste atuais também podem começar com APP_USR. O ambiente
            // é escolhido explicitamente por MERCADOPAGO_SANDBOX.
            String checkoutUrl = sandboxMode
                    ? data.path("sandbox_init_point").asText("")
                    : data.path("init_point").asText("");
            if (checkoutUrl == null || checkoutUrl.isBlank()) {
                String expectedField = sandboxMode ? "sandbox_init_point" : "init_point";
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "O Mercado Pago não retornou " + expectedField + ". Confira se o Access Token e MERCADOPAGO_SANDBOX correspondem ao mesmo ambiente.");
            }
            payment.setInitPoint(checkoutUrl);
            payments.save(payment);
            reservation.setStatus("AGUARDANDO_PAGAMENTO");
            reservation.setDemonstracao(false);
            reservations.save(reservation);
            reservationService.atualizarStatusVeiculos(reservation, "AGUARDANDO_PAGAMENTO");

            Map<String,Object> result=new LinkedHashMap<>();
            result.put("pagamentoId",payment.getId());
            result.put("preferenceId",payment.getPreferenceId());
            result.put("initPoint",payment.getInitPoint());
            result.put("sandboxInitPoint",data.path("sandbox_init_point").asText(null));
            result.put("metodoEscolhido",payment.getMetodoEscolhido());
            result.put("status",payment.getStatus());
            result.put("sandbox",sandboxMode);
            return result;
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Falha ao comunicar com o Mercado Pago: "+e.getMessage());
        }
    }

    /** Registra um método demonstrativo sem solicitar token do Mercado Pago e sem receber dados de cartão. */
    @Transactional public Map<String,Object> createDemoPayment(Reserva reservation, String metodoEscolhido) {
        if ("RESERVAR".equalsIgnoreCase(reservation.getTipoContratacao())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Uma reserva sem pagamento não deve criar uma transação demonstrativa.");
        }
        String selected = normalizeMethod(metodoEscolhido);
        if (!List.of("PIX", "CREDIT_CARD", "DEBIT_CARD").contains(selected)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha Pix, crédito ou débito para a demonstração.");
        }
        String reservationStatus = reservation.getStatus() == null ? "" : reservation.getStatus().toUpperCase(Locale.ROOT);
        if (List.of("CANCELADA", "CANCELADO", "ALUGADO", "APROVADO", "PAGO", "CONFIRMADA", "PAGAMENTO_APROVADO_APOS_CANCELAMENTO").contains(reservationStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Esta reserva não aceita uma nova tentativa de pagamento.");
        }

        Pagamento payment = new Pagamento();
        payment.setReserva(reservation);
        payment.setValor(reservation.getTotal());
        payment.setMetodoEscolhido(selected);
        payment.setStatus("DEMONSTRACAO");
        payment.setPreferenceId(null);
        payment.setProviderPaymentId(null);
        payment.setInitPoint(null);
        payments.save(payment);

        // A confirmação Pix/cartão local é explicitamente uma simulação acadêmica:
        // altera o estado funcional para ALUGADO, mas mantém demonstracao=true e
        // cobrancaRealizada=false para não representar uma cobrança real.
        reservation.setStatus("ALUGADO");
        reservation.setDemonstracao(true);
        reservations.save(reservation);
        reservationService.atualizarStatusVeiculos(reservation, "ALUGADO");

        Map<String,Object> result = new LinkedHashMap<>();
        result.put("pagamentoId", payment.getId());
        result.put("reservaId", reservation.getId());
        result.put("metodoEscolhido", selected);
        result.put("status", "DEMONSTRACAO");
        result.put("reservaStatus", reservation.getStatus());
        result.put("statusVeiculo", "ALUGADO");
        result.put("demonstracao", true);
        result.put("cobrancaRealizada", false);
        result.put("referencia", "STREETCAR-DEMO-" + reservation.getId() + "-" + payment.getId());
        result.put("mensagem", "Registro demonstrativo. Nenhuma cobrança ou transferência foi realizada.");
        return result;
    }

    private String normalizeMethod(String value) {
        if (value == null || value.isBlank()) return "CHECKOUT";
        String method=value.trim().toUpperCase(Locale.ROOT);
        return switch (method) {
            case "PIX", "CREDIT_CARD", "DEBIT_CARD", "CHECKOUT" -> method;
            default -> "CHECKOUT";
        };
    }

    private String methodLabel(String method) {
        return switch (method) {
            case "PIX" -> "Pix";
            case "CREDIT_CARD" -> "cartão de crédito";
            case "DEBIT_CARD" -> "cartão de débito";
            default -> "Checkout Pro";
        };
    }

    private Map<String,Object> paymentRulesFor(String method) {
        Map<String,Object> rules=new LinkedHashMap<>();
        List<Map<String,String>> excluded = switch (method) {
            case "PIX" -> List.of(
                    Map.of("id","credit_card"), Map.of("id","debit_card"),
                    Map.of("id","prepaid_card"), Map.of("id","ticket"));
            case "CREDIT_CARD" -> List.of(
                    Map.of("id","bank_transfer"), Map.of("id","debit_card"),
                    Map.of("id","prepaid_card"), Map.of("id","ticket"));
            case "DEBIT_CARD" -> List.of(
                    Map.of("id","bank_transfer"), Map.of("id","credit_card"),
                    Map.of("id","prepaid_card"), Map.of("id","ticket"));
            default -> List.of();
        };
        if (!excluded.isEmpty()) rules.put("excluded_payment_types", excluded);
        return rules;
    }


    @Transactional public Map<String,Object> getStatus(Long paymentId, Long userId, boolean admin, String returnedProviderPaymentId) {
        Pagamento payment=payments.findById(paymentId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Pagamento não encontrado."));
        if (!admin && !payment.getReserva().getUsuario().getId().equals(userId)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Sem acesso a este pagamento.");

        if (token != null && !token.isBlank() && payment.getPreferenceId() != null && !payment.getPreferenceId().isBlank()) {
            try {
                refreshFromProvider(payment, returnedProviderPaymentId);
            } catch (Exception ex) {
                // Mantém o último estado gravado; a tela informa pendência e permite tentar novamente.
            }
        }
        return statusMap(payment);
    }

    @Transactional public Map<String,Object> getLatestStatusForReservation(Long reservationId, Long userId, boolean admin, String returnedProviderPaymentId) {
        Pagamento payment = payments.findByReservaIdOrderByIdDesc(reservationId).stream()
                .filter(candidate -> candidate.getPreferenceId() != null && !candidate.getPreferenceId().isBlank())
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ainda não existe pagamento Mercado Pago para esta reserva."));
        return getStatus(payment.getId(), userId, admin, returnedProviderPaymentId);
    }

    private void refreshFromProvider(Pagamento payment, String returnedProviderPaymentId) throws Exception {
        String providerId = returnedProviderPaymentId;
        if (providerId == null || providerId.isBlank()) providerId = payment.getProviderPaymentId();

        HttpRequest request;
        if (providerId != null && !providerId.isBlank()) {
            request = HttpRequest.newBuilder(URI.create("https://api.mercadopago.com/v1/payments/" + URLEncoder.encode(providerId, StandardCharsets.UTF_8)))
                    .timeout(Duration.ofSeconds(15)).header("Authorization", "Bearer " + token).GET().build();
        } else {
            // O Checkout Pro normalmente só fornece o payment_id no retorno/webhook.
            // Enquanto esse retorno não chega, pesquisamos pela referência da reserva.
            DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'").withZone(ZoneOffset.UTC);
            String end = fmt.format(Instant.now());
            String begin = fmt.format(Instant.now().minus(Duration.ofDays(30)));
            String query = "sort=date_created&criteria=desc"
                    + "&external_reference=" + URLEncoder.encode(String.valueOf(payment.getReserva().getId()), StandardCharsets.UTF_8)
                    + "&range=date_created&begin_date=" + URLEncoder.encode(begin, StandardCharsets.UTF_8)
                    + "&end_date=" + URLEncoder.encode(end, StandardCharsets.UTF_8);
            request = HttpRequest.newBuilder(URI.create("https://api.mercadopago.com/v1/payments/search?" + query))
                    .timeout(Duration.ofSeconds(15)).header("Authorization", "Bearer " + token).GET().build();
        }

        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
        JsonNode responseData = mapper.readTree(response.body());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            String message = responseData.path("message").asText("Não foi possível consultar o pagamento no Mercado Pago.");
            throw new IllegalStateException(message);
        }

        if (responseData.isArray()) {
            applyProviderStatus(payment, responseData);
            return;
        }
        JsonNode results = responseData.path("results");
        if (results.isArray()) {
            for (JsonNode candidate : results) {
                String preferenceId = candidate.path("preference_id").asText("");
                if (!preferenceId.isBlank() && !preferenceId.equals(payment.getPreferenceId())) continue;
                String reference = candidate.path("external_reference").asText("");
                if (!String.valueOf(payment.getReserva().getId()).equals(reference)) continue;
                String previousProviderId = payment.getProviderPaymentId();
                applyProviderStatus(payment, candidate);
                if (payment.getProviderPaymentId() != null
                        && !payment.getProviderPaymentId().equals(previousProviderId)) break;
            }
        } else {
            applyProviderStatus(payment, responseData);
        }
    }


    public boolean isWebhookSignatureValid(String paymentId, String signature, String requestId) {
        if (webhookSecret == null || webhookSecret.isBlank() || paymentId == null || signature == null || requestId == null) return false;
        try {
            String timestamp=null, receivedHash=null;
            for (String part : signature.split(",")) {
                String[] pair=part.trim().split("=",2);
                if (pair.length==2 && "ts".equals(pair[0])) timestamp=pair[1];
                if (pair.length==2 && "v1".equals(pair[0])) receivedHash=pair[1];
            }
            if (timestamp==null || receivedHash==null) return false;
            String manifest="id:"+paymentId.toLowerCase(Locale.ROOT)+";request-id:"+requestId+";ts:"+timestamp+";";
            Mac mac=Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8),"HmacSHA256"));
            byte[] hash=mac.doFinal(manifest.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex=new StringBuilder();
            for (byte b : hash) hex.append(String.format("%02x", b));
            return MessageDigest.isEqual(hex.toString().getBytes(StandardCharsets.UTF_8), receivedHash.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ignored) { return false; }
    }

    @Transactional public void processWebhook(String providerPaymentId) {
        if (providerPaymentId==null || providerPaymentId.isBlank() || token==null || token.isBlank()) return;
        try {
            HttpRequest request=HttpRequest.newBuilder(URI.create("https://api.mercadopago.com/v1/payments/"+providerPaymentId))
                    .timeout(Duration.ofSeconds(15)).header("Authorization","Bearer "+token).GET().build();
            HttpResponse<String> response=client.send(request,HttpResponse.BodyHandlers.ofString());
            if (response.statusCode()<200 || response.statusCode()>=300) return;
            JsonNode paymentData=mapper.readTree(response.body());
            Pagamento payment=payments.findFirstByProviderPaymentId(providerPaymentId).orElse(null);
            if (payment==null) {
                String reference=paymentData.path("external_reference").asText("");
                if (reference.isBlank()) return;
                Long reservationId=Long.valueOf(reference);
                Reserva reservation=reservations.findById(reservationId).orElse(null);
                if (reservation==null) return;
                payment=payments.findByReservaIdOrderByIdDesc(reservationId).stream()
                        .filter(candidate -> candidate.getPreferenceId() != null && !candidate.getPreferenceId().isBlank())
                        .filter(candidate -> !"DEMONSTRACAO".equalsIgnoreCase(candidate.getStatus()))
                        .findFirst().orElse(null);
            }
            if (payment==null) return;
            applyProviderStatus(payment, paymentData);
        } catch (Exception ignored) { /* Webhook é idempotente: nunca confirma sem validar a resposta da API. */ }
    }

    private void applyProviderStatus(Pagamento payment, JsonNode paymentData) {
        String reference=paymentData.path("external_reference").asText("");
        if (!reference.equals(String.valueOf(payment.getReserva().getId()))) return;
        JsonNode amountNode=paymentData.get("transaction_amount");
        if (amountNode == null || !amountNode.isNumber()) return;
        BigDecimal received=amountNode.decimalValue();
        if (received.compareTo(payment.getValor()) != 0) return;
        String currency=paymentData.path("currency_id").asText("");
        if (!"BRL".equalsIgnoreCase(currency)) return;
        String preferenceId=paymentData.path("preference_id").asText("");
        if (!preferenceId.isBlank() && payment.getPreferenceId()!=null && !preferenceId.equals(payment.getPreferenceId())) return;

        String providerId=paymentData.path("id").asText(payment.getProviderPaymentId());
        String status=paymentData.path("status").asText("pending").toUpperCase(Locale.ROOT);
        Reserva reservation=payment.getReserva();
        String currentReservationStatus=reservation.getStatus()==null?"":reservation.getStatus().toUpperCase(Locale.ROOT);

        // Notificações e consultas podem chegar fora de ordem. Uma aprovação já
        // confirmada nunca deve voltar para PENDENTE/RECUSADO por um evento antigo.
        if (List.of("ALUGADO", "APROVADO", "PAGO", "CONFIRMADA").contains(currentReservationStatus)
                && !"APPROVED".equals(status)) return;
        if ("PAGAMENTO_APROVADO_APOS_CANCELAMENTO".equals(currentReservationStatus)) return;

        payment.setProviderPaymentId(providerId);
        payment.setStatus(status);
        payments.save(payment);

        if ("CANCELADA".equals(currentReservationStatus) || "CANCELADO".equals(currentReservationStatus)) {
            if ("APPROVED".equals(status)) reservation.setStatus("PAGAMENTO_APROVADO_APOS_CANCELAMENTO");
            reservations.save(reservation);
            return;
        }
        switch (status) {
            case "APPROVED" -> {
                reservation.setStatus("ALUGADO");
                reservation.setDemonstracao(false);
                reservations.save(reservation);
                reservationService.atualizarStatusVeiculos(reservation, "ALUGADO");
            }
            case "REJECTED" -> {
                reservation.setStatus("RECUSADO");
                reservation.setDemonstracao(false);
                reservations.save(reservation);
                reservationService.atualizarStatusVeiculos(reservation, "RECUSADO");
            }
            case "CANCELLED" -> {
                reservation.setStatus("CANCELADO");
                reservation.setDemonstracao(false);
                reservations.save(reservation);
                reservationService.atualizarStatusVeiculos(reservation, "CANCELADO");
            }
            default -> {
                reservation.setStatus("AGUARDANDO_PAGAMENTO");
                reservation.setDemonstracao(false);
                reservations.save(reservation);
                reservationService.atualizarStatusVeiculos(reservation, "AGUARDANDO_PAGAMENTO");
            }
        }
    }

    private Map<String,Object> statusMap(Pagamento payment) {
        Map<String,Object> result=new LinkedHashMap<>(); result.put("id",payment.getId()); result.put("reservaId",payment.getReserva().getId());
        result.put("status",payment.getStatus()); result.put("valor",payment.getValor()); result.put("preferenceId",payment.getPreferenceId());
        result.put("providerPaymentId",payment.getProviderPaymentId()); result.put("initPoint",payment.getInitPoint());
        result.put("reservaStatus",payment.getReserva().getStatus());
        result.put("metodoEscolhido",normalizeMethod(payment.getMetodoEscolhido()));
        result.put("demonstracao", "DEMONSTRACAO".equalsIgnoreCase(payment.getStatus()));
        result.put("cobrancaRealizada", "APPROVED".equalsIgnoreCase(payment.getStatus()));
        return result;
    }
}
