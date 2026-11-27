package com.streetcar.api.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.streetcar.api.entity.Reserva;
import com.streetcar.api.entity.Usuario;
import com.streetcar.api.entity.Veiculo;
import com.streetcar.api.repository.ReservaRepository;
import com.streetcar.api.repository.VeiculoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ReservaService {
    private final ReservaRepository reservations;
    private final VeiculoRepository vehicles;
    private final ObjectMapper mapper;

    public ReservaService(ReservaRepository reservations, VeiculoRepository vehicles, ObjectMapper mapper) {
        this.reservations=reservations; this.vehicles=vehicles; this.mapper=mapper;
    }

    @Transactional
    public Map<String,Object> create(Usuario user, Map<String,Object> body) {
        Object rawItems=body.get("items");
        if (!(rawItems instanceof List<?> list) || list.isEmpty()) throw new IllegalArgumentException("A contratação precisa conter pelo menos um veículo.");

        String tipo = String.valueOf(body.getOrDefault("tipoContratacao", "ALUGAR")).trim().toUpperCase(Locale.ROOT);
        if (!Set.of("ALUGAR", "RESERVAR").contains(tipo)) tipo = "ALUGAR";
        boolean apenasReserva = "RESERVAR".equals(tipo);

        List<Map<String,Object>> normalized=new ArrayList<>();
        BigDecimal total=BigDecimal.ZERO;
        for (Object raw : list) {
            if (!(raw instanceof Map<?,?> source)) throw new IllegalArgumentException("Item de contratação inválido.");
            Map<String,Object> item=new HashMap<>(); source.forEach((k,v)->item.put(String.valueOf(k),v));
            Object rawId=item.getOrDefault("vehicleId", item.get("id"));
            Long vehicleId=Long.valueOf(String.valueOf(rawId));
            Veiculo vehicle=vehicles.findById(vehicleId).orElseThrow(()->new IllegalArgumentException("Um dos veículos não foi encontrado."));
            if (!vehicle.isDisponivel()) throw new IllegalArgumentException(vehicle.getNome()+" não está ativo para contratação.");

            LocalDate start=parseDate(item.get("dataInicio"));
            LocalDate end=parseDate(item.get("dataFim"));
            if (start==null || end==null || start.isBefore(LocalDate.now()) || !end.isAfter(start))
                throw new IllegalArgumentException("Informe retirada a partir de hoje e devolução posterior para "+vehicle.getNome()+".");
            long days=ChronoUnit.DAYS.between(start,end);
            if (days<1 || days>90) throw new IllegalArgumentException("O período deve ter entre 1 e 90 diárias.");
            assertPeriodAvailable(vehicleId,start,end);

            BigDecimal line=vehicle.getPrecoDia().multiply(BigDecimal.valueOf(days));
            total=total.add(line);
            Map<String,Object> normalizedItem=new LinkedHashMap<>();
            normalizedItem.put("id", vehicle.getId());
            normalizedItem.put("vehicleId", vehicle.getId());
            normalizedItem.put("nome", vehicle.getNome());
            normalizedItem.put("categoria", vehicle.getCategoria());
            normalizedItem.put("precoDia", vehicle.getPrecoDia());
            normalizedItem.put("dias", days);
            normalizedItem.put("dataInicio", start.toString());
            normalizedItem.put("dataFim", end.toString());
            normalizedItem.put("imagem", vehicle.getImagem());
            normalizedItem.put("statusVeiculo", "RESERVADO");
            normalized.add(normalizedItem);
        }

        Reserva reservation=new Reserva();
        reservation.setUsuario(user);
        reservation.setTipoContratacao(tipo);
        reservation.setDemonstracao(false);
        reservation.setStatus(apenasReserva ? "RESERVADO" : "AGUARDANDO_PAGAMENTO");
        reservation.setTotal(total);
        reservation.setDataCriacao(LocalDateTime.now());
        try { reservation.setItensJson(mapper.writeValueAsString(normalized)); }
        catch (Exception ex) { throw new IllegalStateException("Não foi possível montar os itens da contratação."); }

        reservations.save(reservation);
        atualizarStatusVeiculos(reservation, "RESERVADO");
        return toMap(reservation);
    }

    public Map<String,Object> toMap(Reserva reservation) {
        List<Map<String,Object>> items;
        try { items=mapper.readValue(reservation.getItensJson(), new TypeReference<>(){}); }
        catch (Exception ex) { items=new ArrayList<>(); }
        String status=normalize(reservation.getStatus());
        String vehicleStatus = "ALUGADO".equals(status) || "APROVADO".equals(status) || "PAGO".equals(status) || "CONFIRMADA".equals(status)
                ? "ALUGADO" : "RESERVADO".equals(status) || "AGUARDANDO_PAGAMENTO".equals(status) || "PENDENTE".equals(status)
                ? "RESERVADO" : "CANCELADO".equals(status) || "CANCELADA".equals(status) ? "CANCELADO" : "DISPONIVEL";
        for (Map<String,Object> item : items) item.put("statusVeiculo", vehicleStatus);

        Map<String,Object> out=new LinkedHashMap<>();
        out.put("id", reservation.getId());
        out.put("usuarioId", reservation.getUsuario().getId());
        out.put("usuarioNome", reservation.getUsuario().getNome());
        out.put("usuarioEmail", reservation.getUsuario().getEmail());
        out.put("status", reservation.getStatus());
        out.put("statusVeiculo", vehicleStatus);
        out.put("tipoContratacao", reservation.getTipoContratacao());
        out.put("tipo", "ALUGAR".equalsIgnoreCase(reservation.getTipoContratacao()) ? "LOCAÇÃO" : "RESERVA");
        out.put("demonstracao", reservation.isDemonstracao());
        out.put("total", reservation.getTotal());
        out.put("createdAt", reservation.getDataCriacao());
        out.put("data", reservation.getDataCriacao().toLocalDate().toString());
        out.put("items", items);
        return out;
    }

    public void assertOwnerOrAdmin(Reserva reservation, Usuario user) {
        if (!"ADMIN".equalsIgnoreCase(user.getPerfil()) && !reservation.getUsuario().getId().equals(user.getId()))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Você não tem acesso a esta reserva.");
    }

    /** Atualiza o status operacional de todos os veículos da reserva. */
    @Transactional
    public void atualizarStatusVeiculos(Reserva reservation, String requestedStatus) {
        String normalized=normalize(requestedStatus);
        boolean release = Set.of("CANCELADA", "CANCELADO", "RECUSADO", "REJEITADO").contains(normalized);
        List<Map<String,Object>> items=readItems(reservation);
        for (Map<String,Object> item : items) {
            Long vehicleId=vehicleId(item);
            if (vehicleId==null) continue;
            Veiculo vehicle=vehicles.findById(vehicleId).orElse(null);
            if (vehicle==null) continue;
            String vehicleStatus;
            if (release) {
                vehicleStatus=vehicle.isDisponivel()
                        ? recalculateVehicleStatus(vehicleId, reservation.getId())
                        : "INATIVO";
                item.put("statusVeiculo", "CANCELADO".equals(normalized) || "CANCELADA".equals(normalized) ? "CANCELADO" : vehicleStatus);
            } else if ("ALUGADO".equals(normalized) || "APROVADO".equals(normalized) || "PAGO".equals(normalized) || "CONFIRMADA".equals(normalized)) {
                vehicleStatus="ALUGADO";
                item.put("statusVeiculo", "ALUGADO");
            } else {
                // Preserva uma locação já ativa de outro período; se não houver,
                // a nova contratação deixa o veículo operacionalmente reservado.
                vehicleStatus=recalculateVehicleStatus(vehicleId, reservation.getId());
                if ("DISPONIVEL".equals(vehicleStatus)) vehicleStatus="RESERVADO";
                item.put("statusVeiculo", "RESERVADO");
            }
            vehicle.setStatus(vehicleStatus);
            vehicles.save(vehicle);
        }
        writeItems(reservation, items);
    }

    private String recalculateVehicleStatus(Long vehicleId, Long ignoredReservationId) {
        boolean reserved=false;
        for (Reserva other : reservations.findAll()) {
            if (Objects.equals(other.getId(), ignoredReservationId)) continue;
            String status=normalize(other.getStatus());
            if (Set.of("CANCELADA","CANCELADO","RECUSADO","REJEITADO","PAGAMENTO_APROVADO_APOS_CANCELAMENTO").contains(status)) continue;
            for (Map<String,Object> item : readItems(other)) {
                if (!Objects.equals(vehicleId, vehicleId(item))) continue;
                if (Set.of("ALUGADO","APROVADO","PAGO","CONFIRMADA").contains(status)) return "ALUGADO";
                if (Set.of("RESERVADO","AGUARDANDO_PAGAMENTO","PENDENTE").contains(status)) reserved=true;
            }
        }
        return reserved ? "RESERVADO" : "DISPONIVEL";
    }

    private void assertPeriodAvailable(Long vehicleId, LocalDate start, LocalDate end) {
        for (Reserva existing : reservations.findAll()) {
            if (Set.of("CANCELADA","CANCELADO","RECUSADO","REJEITADO","PAGAMENTO_APROVADO_APOS_CANCELAMENTO").contains(normalize(existing.getStatus()))) continue;
            for (Map<String,Object> item : readItems(existing)) {
                if (!Objects.equals(vehicleId, vehicleId(item))) continue;
                LocalDate oldStart=parseDate(item.get("dataInicio"));
                LocalDate oldEnd=parseDate(item.get("dataFim"));
                if (oldStart!=null && oldEnd!=null && start.isBefore(oldEnd) && end.isAfter(oldStart))
                    throw new IllegalArgumentException("O veículo já possui uma reserva ou locação nesse período. Escolha outras datas.");
            }
        }
    }

    private List<Map<String,Object>> readItems(Reserva reservation) {
        try { return mapper.readValue(reservation.getItensJson(), new TypeReference<>(){}); }
        catch (Exception ignored) { return new ArrayList<>(); }
    }
    private void writeItems(Reserva reservation, List<Map<String,Object>> items) {
        try { reservation.setItensJson(mapper.writeValueAsString(items)); reservations.save(reservation); }
        catch (Exception ex) { throw new IllegalStateException("Não foi possível atualizar os itens da reserva."); }
    }
    private Long vehicleId(Map<String,Object> item) {
        Object id=item.getOrDefault("vehicleId", item.get("id"));
        if (id==null) return null;
        try { return Long.valueOf(String.valueOf(id)); } catch (Exception ignored) { return null; }
    }
    private String normalize(String value) { return value==null ? "" : value.trim().toUpperCase(Locale.ROOT); }
    private LocalDate parseDate(Object value) {
        if (value==null) return null;
        try { return LocalDate.parse(String.valueOf(value)); }
        catch (Exception e) { throw new IllegalArgumentException("Data inválida. Use o formato AAAA-MM-DD."); }
    }
}
