package com.streetcar.api.controller;
import com.streetcar.api.entity.Usuario;
import com.streetcar.api.repository.UsuarioRepository;
import com.streetcar.api.service.CurrentUserService;
import com.streetcar.api.service.UsuarioService;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
@RestController @RequestMapping("/api/usuarios")
public class UsuarioController {
    private final UsuarioRepository repository; private final CurrentUserService current; private final UsuarioService service;
    public UsuarioController(UsuarioRepository repository, CurrentUserService current, UsuarioService service) { this.repository=repository; this.current=current; this.service=service; }
    @GetMapping public List<Map<String,Object>> all() { return repository.findAll().stream().filter(user -> "CLIENTE".equalsIgnoreCase(user.getPerfil())).map(service::publicUser).toList(); }
    @GetMapping("/me") public Map<String,Object> me() { return service.publicUser(current.get()); }
    @GetMapping("/{id}") public Map<String,Object> one(@PathVariable Long id) { return service.publicUser(repository.findById(id).orElseThrow(()->new IllegalArgumentException("Cliente não encontrado."))); }
    @PutMapping("/{id}") public Map<String,Object> updateClient(@PathVariable Long id, @RequestBody Map<String,Object> body) {
        Usuario user=repository.findById(id).orElseThrow(()->new IllegalArgumentException("Cliente não encontrado."));
        if (body.get("nome") != null) user.setNome(String.valueOf(body.get("nome")).trim());
        if (body.get("telefone") != null) user.setTelefone(String.valueOf(body.get("telefone")).trim());
        if (body.get("cpf") != null) user.setCpf(String.valueOf(body.get("cpf")).trim());
        if (body.get("cnh") != null) user.setCnh(String.valueOf(body.get("cnh")).trim());
        if (body.get("ativo") != null) user.setAtivo(Boolean.parseBoolean(String.valueOf(body.get("ativo"))));
        return service.publicUser(repository.save(user));
    }
    @DeleteMapping("/{id}") public Map<String,Object> deactivate(@PathVariable Long id) {
        Usuario user=repository.findById(id).orElseThrow(()->new IllegalArgumentException("Cliente não encontrado."));
        user.setAtivo(false); return service.publicUser(repository.save(user));
    }
    @PutMapping("/me") public Map<String,Object> update(@RequestBody Map<String,Object> body) {
        Usuario user=current.get();
        if (body.get("nome") != null) user.setNome(String.valueOf(body.get("nome")).trim());
        if (body.get("telefone") != null) user.setTelefone(String.valueOf(body.get("telefone")).trim());
        if (body.get("cpf") != null) user.setCpf(String.valueOf(body.get("cpf")).trim());
        if (body.get("cnh") != null) user.setCnh(String.valueOf(body.get("cnh")).trim());
        if (body.get("email") != null && !user.getEmail().equalsIgnoreCase(String.valueOf(body.get("email")))) throw new IllegalArgumentException("Para alterar o e-mail, solicite suporte ao administrador.");
        return service.publicUser(repository.save(user));
    }
}
