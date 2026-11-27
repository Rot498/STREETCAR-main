package com.streetcar.api.controller;
import com.streetcar.api.entity.Reserva;
import com.streetcar.api.repository.ReservaRepository;
import com.streetcar.api.service.CurrentUserService;
import com.streetcar.api.service.MercadoPagoService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;
@RestController @RequestMapping("/api/pagamentos")
public class PagamentoController {
    private final ReservaRepository reservations; private final CurrentUserService current; private final MercadoPagoService payments;
    public PagamentoController(ReservaRepository reservations, CurrentUserService current, MercadoPagoService payments) { this.reservations=reservations; this.current=current; this.payments=payments; }
    @PostMapping("/preferencia") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createPreference(@RequestBody Map<String,Object> body) {
        Long reservationId=Long.valueOf(String.valueOf(body.get("reservaId")));
        Reserva reservation=reservations.findById(reservationId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Reserva não encontrada."));
        var user=current.get();
        if (!"ADMIN".equalsIgnoreCase(user.getPerfil()) && !reservation.getUsuario().getId().equals(user.getId())) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Sem acesso a esta reserva.");
        if ("CANCELADA".equalsIgnoreCase(reservation.getStatus()) || "CANCELADO".equalsIgnoreCase(reservation.getStatus())
                || "PAGAMENTO_APROVADO_APOS_CANCELAMENTO".equalsIgnoreCase(reservation.getStatus()))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Esta reserva foi cancelada ou encaminhada para revisão e não pode receber uma nova cobrança.");
        return payments.createPreference(reservation, body.get("metodoPagamento") == null ? "CHECKOUT" : String.valueOf(body.get("metodoPagamento")));
    }
    @PostMapping("/demonstracao") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createDemoPayment(@RequestBody Map<String,Object> body) {
        Long reservationId=Long.valueOf(String.valueOf(body.get("reservaId")));
        Reserva reservation=reservations.findById(reservationId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Reserva não encontrada."));
        var user=current.get();
        if (!"ADMIN".equalsIgnoreCase(user.getPerfil()) && !reservation.getUsuario().getId().equals(user.getId())) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Sem acesso a esta reserva.");
        return payments.createDemoPayment(reservation, String.valueOf(body.getOrDefault("metodoPagamento", "PIX")));
    }

    @GetMapping("/reserva/{reservationId}") public Map<String,Object> statusByReservation(
            @PathVariable Long reservationId,
            @RequestParam(required=false) String providerPaymentId) {
        var user=current.get();
        Reserva reservation=reservations.findById(reservationId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Reserva não encontrada."));
        if (!"ADMIN".equalsIgnoreCase(user.getPerfil()) && !reservation.getUsuario().getId().equals(user.getId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Sem acesso a esta reserva.");
        return payments.getLatestStatusForReservation(reservationId,user.getId(),"ADMIN".equalsIgnoreCase(user.getPerfil()),providerPaymentId);
    }

    @GetMapping("/{id}") public Map<String,Object> status(@PathVariable Long id,
            @RequestParam(required=false) String providerPaymentId) {
        var user=current.get();
        return payments.getStatus(id,user.getId(),"ADMIN".equalsIgnoreCase(user.getPerfil()),providerPaymentId);
    }
    @PostMapping("/webhook") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void webhook(@RequestBody(required=false) Map<String,Object> body,
                        @RequestParam(name="data.id", required=false) String dataId,
                        @RequestParam(required=false) String id,
                        @RequestHeader(value="x-signature", required=false) String signature,
                        @RequestHeader(value="x-request-id", required=false) String requestId) {
        String paymentId=dataId != null ? dataId : id;
        if (paymentId==null && body!=null) {
            Object data=body.get("data");
            if (data instanceof Map<?,?> map && map.get("id")!=null) paymentId=String.valueOf(map.get("id"));
            if (paymentId==null && body.get("id")!=null) paymentId=String.valueOf(body.get("id"));
        }
        if (!payments.isWebhookSignatureValid(paymentId, signature, requestId)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Assinatura do webhook inválida ou segredo não configurado.");
        payments.processWebhook(paymentId);
    }
}
