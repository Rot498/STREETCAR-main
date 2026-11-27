package com.streetcar.api.controller;

import com.streetcar.api.entity.Reserva;
import com.streetcar.api.repository.ReservaRepository;
import com.streetcar.api.service.CurrentUserService;
import com.streetcar.api.service.ReservaService;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/reservas")
public class ReservaController {
    private final ReservaRepository repository;
    private final CurrentUserService current;
    private final ReservaService service;

    public ReservaController(ReservaRepository repository, CurrentUserService current, ReservaService service) {
        this.repository=repository; this.current=current; this.service=service;
    }

    @GetMapping("/minhas")
    public List<Map<String,Object>> mine() {
        var user=current.get();
        return repository.findByUsuarioIdOrderByDataCriacaoDesc(user.getId()).stream().map(service::toMap).toList();
    }

    @GetMapping("/{id}")
    public Map<String,Object> one(@PathVariable Long id) {
        var user=current.get();
        Reserva reservation=repository.findById(id).orElseThrow(()->new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND,"Reserva não encontrada."));
        service.assertOwnerOrAdmin(reservation,user);
        return service.toMap(reservation);
    }

    @GetMapping
    public List<Map<String,Object>> all() {
        if (!"ADMIN".equalsIgnoreCase(current.get().getPerfil())) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN);
        return repository.findAll().stream().map(service::toMap).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> create(@RequestBody Map<String,Object> body) { return service.create(current.get(),body); }

    @PatchMapping("/{id}/cancelar")
    @Transactional
    public Map<String,Object> cancel(@PathVariable Long id) {
        var user=current.get();
        Reserva reservation=repository.findById(id).orElseThrow(()->new IllegalArgumentException("Reserva não encontrada."));
        service.assertOwnerOrAdmin(reservation,user);
        String status = reservation.getStatus() == null ? "" : reservation.getStatus().toUpperCase();
        if (Set.of("CANCELADA", "CANCELADO").contains(status))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Esta reserva já foi cancelada.");
        if (!Set.of("RESERVADO", "AGUARDANDO_PAGAMENTO", "PENDENTE", "RECUSADO", "REJEITADO").contains(status)) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Somente reservas ainda não alugadas podem ser canceladas pelo aplicativo. Para cancelar uma locação paga, fale com o atendimento.");
        }
        reservation.setStatus("CANCELADA");
        repository.save(reservation);
        service.atualizarStatusVeiculos(reservation, "CANCELADA");
        return service.toMap(reservation);
    }
}
