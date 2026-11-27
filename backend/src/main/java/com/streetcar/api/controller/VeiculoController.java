package com.streetcar.api.controller;
import com.streetcar.api.entity.Veiculo;
import com.streetcar.api.repository.VeiculoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
@RestController @RequestMapping("/api/veiculos")
public class VeiculoController {
    private final VeiculoRepository repository;
    public VeiculoController(VeiculoRepository repository) { this.repository=repository; }
    @GetMapping public List<Veiculo> all() { return repository.findAll(); }
    @GetMapping("/disponiveis") public List<Veiculo> available() { return repository.findByDisponivelTrue(); }
    @GetMapping("/{id}") public Veiculo one(@PathVariable Long id) { return repository.findById(id).orElseThrow(() -> new IllegalArgumentException("Veículo não encontrado.")); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public Veiculo create(@RequestBody Map<String,Object> body) { return repository.save(fromBody(new Veiculo(), body)); }
    @PutMapping("/{id}") public Veiculo update(@PathVariable Long id, @RequestBody Map<String,Object> body) { Veiculo vehicle=one(id); return repository.save(fromBody(vehicle, body)); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable Long id) {
        Veiculo vehicle=one(id);
        vehicle.setDisponivel(false);
        vehicle.setStatus("INATIVO");
        repository.save(vehicle);
    }
    private Veiculo fromBody(Veiculo v, Map<String,Object> body) {
        if (body.containsKey("nome")) v.setNome(String.valueOf(body.get("nome")).trim());
        if (body.containsKey("categoria")) v.setCategoria(String.valueOf(body.get("categoria")).trim());
        if (body.containsKey("ano")) v.setAno(Integer.valueOf(String.valueOf(body.get("ano"))));
        if (body.containsKey("precoDia")) v.setPrecoDia(new BigDecimal(String.valueOf(body.get("precoDia"))));
        if (body.containsKey("imagem")) v.setImagem(String.valueOf(body.get("imagem")));
        if (body.containsKey("descricao")) v.setDescricao(String.valueOf(body.get("descricao")));
        if (body.containsKey("disponivel")) {
            boolean active=Boolean.parseBoolean(String.valueOf(body.get("disponivel")));
            v.setDisponivel(active);
            if (!active) v.setStatus("INATIVO");
            else if ("INATIVO".equalsIgnoreCase(v.getStatus())) v.setStatus("DISPONIVEL");
        }
        if (body.containsKey("lugares")) v.setLugares(Integer.valueOf(String.valueOf(body.get("lugares"))));
        if (body.containsKey("cambio")) v.setCambio(String.valueOf(body.get("cambio")).trim());
        if (body.containsKey("combustivel")) v.setCombustivel(String.valueOf(body.get("combustivel")).trim());
        if (body.containsKey("arCondicionado")) v.setArCondicionado(Boolean.parseBoolean(String.valueOf(body.get("arCondicionado"))));
        if (v.getNome()==null || v.getNome().isBlank() || v.getAno()==null || v.getAno()<1900 || v.getAno()>2100
                || v.getCategoria()==null || !List.of("Hatch","Sedan","SUV").contains(v.getCategoria())
                || v.getPrecoDia()==null || v.getPrecoDia().signum()<=0
                || v.getLugares()==null || v.getLugares()<1 || v.getLugares()>9
                || v.getCambio()==null || v.getCambio().isBlank()
                || v.getCombustivel()==null || v.getCombustivel().isBlank()) {
            throw new IllegalArgumentException("Informe nome, categoria (Hatch, Sedan ou SUV), ano, preço diário, lugares, câmbio e combustível válidos.");
        }
        return v;
    }
}
