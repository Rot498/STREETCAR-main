package com.streetcar.api.controller;
import com.streetcar.api.repository.ReservaRepository;
import com.streetcar.api.repository.UsuarioRepository;
import com.streetcar.api.repository.VeiculoRepository;
import com.streetcar.api.service.ReservaService;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
@RestController @RequestMapping("/api/admin")
public class AdminController {
    private final VeiculoRepository vehicles; private final ReservaRepository reservations; private final UsuarioRepository users;
    private final ReservaService reservationService;
    public AdminController(VeiculoRepository vehicles, ReservaRepository reservations, UsuarioRepository users, ReservaService reservationService) {
        this.vehicles=vehicles; this.reservations=reservations; this.users=users; this.reservationService=reservationService;
    }
    @GetMapping("/resumo") public Map<String,Object> summary() {
        var allReservations=reservations.findAll();
        BigDecimal total=allReservations.stream().filter(r->java.util.Set.of("ALUGADO", "APROVADO", "PAGO", "CONFIRMADA").contains(String.valueOf(r.getStatus()).toUpperCase())).map(r->r.getTotal()).reduce(BigDecimal.ZERO,BigDecimal::add);
        long reservados=vehicles.findAll().stream().filter(v->"RESERVADO".equalsIgnoreCase(v.getStatus())).count();
        long alugados=vehicles.findAll().stream().filter(v->"ALUGADO".equalsIgnoreCase(v.getStatus())).count();
        return Map.of("veiculos",vehicles.count(),"veiculosDisponiveis",vehicles.findByDisponivelTrue().stream().filter(v->"DISPONIVEL".equalsIgnoreCase(v.getStatus())).count(),"veiculosReservados",reservados,"veiculosAlugados",alugados,"clientes",users.findAll().stream().filter(u -> "CLIENTE".equalsIgnoreCase(u.getPerfil())).count(),"reservas",allReservations.size(),"totalPago",total);
    }
    @GetMapping("/exportacao") public Map<String,Object> export() {
        Map<String,Object> data=new LinkedHashMap<>(); data.put("generatedAt", Instant.now().toString());
        data.put("veiculos",vehicles.findAll());
        data.put("usuarios",users.findAll().stream().filter(u -> "CLIENTE".equalsIgnoreCase(u.getPerfil()))
                .map(u -> Map.of("id",u.getId(),"perfil",u.getPerfil(),"ativo",u.isAtivo())).toList());
        data.put("reservas",reservations.findAll().stream().map(reservationService::toMap).map(reservation -> {
            Map<String,Object> safe = new LinkedHashMap<>(reservation);
            safe.remove("usuarioNome"); safe.remove("usuarioEmail"); safe.remove("usuarioId");
            return safe;
        }).toList());
        return data;
    }
}
