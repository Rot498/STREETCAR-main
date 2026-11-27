package com.streetcar.api.controller;
import com.streetcar.api.repository.ReservaRepository;
import com.streetcar.api.service.CurrentUserService;
import com.streetcar.api.service.ReservaService;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Locale;
import java.util.Map;
@RestController @RequestMapping("/api/locacoes")
public class LocacaoController {
    private final ReservaRepository reservations; private final CurrentUserService current; private final ReservaService service;
    public LocacaoController(ReservaRepository reservations, CurrentUserService current, ReservaService service) { this.reservations=reservations; this.current=current; this.service=service; }
    @GetMapping("/minhas") public List<Map<String,Object>> mine() {
        var user=current.get();
        return reservations.findByUsuarioIdOrderByDataCriacaoDesc(user.getId()).stream()
                .filter(r->java.util.Set.of("ALUGADO", "APROVADO", "PAGO", "CONFIRMADA").contains(String.valueOf(r.getStatus()).toUpperCase(Locale.ROOT))).map(service::toMap).toList();
    }
    @GetMapping public List<Map<String,Object>> all() {
        if (!"ADMIN".equalsIgnoreCase(current.get().getPerfil())) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN);
        return reservations.findAll().stream().filter(r->java.util.Set.of("ALUGADO", "APROVADO", "PAGO", "CONFIRMADA").contains(String.valueOf(r.getStatus()).toUpperCase(Locale.ROOT))).map(service::toMap).toList();
    }
}
