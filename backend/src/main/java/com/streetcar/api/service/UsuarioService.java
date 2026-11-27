package com.streetcar.api.service;

import com.streetcar.api.entity.Usuario;
import com.streetcar.api.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@Service
public class UsuarioService {
    private final UsuarioRepository repository;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;
    public UsuarioService(UsuarioRepository repository, PasswordEncoder encoder, JwtService jwtService) {
        this.repository = repository; this.encoder = encoder; this.jwtService = jwtService;
    }

    @Transactional public Map<String, Object> register(Map<String, Object> body) {
        String nome = text(body.get("nome"));
        String email = text(body.get("email")).toLowerCase(Locale.ROOT);
        String telefone = text(body.get("telefone"));
        String senha = text(body.get("senha"));
        if (nome.isBlank() || email.isBlank() || telefone.isBlank() || senha.length() < 6)
            throw new IllegalArgumentException("Informe nome, e-mail, telefone e senha com pelo menos 6 caracteres.");
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) throw new IllegalArgumentException("Informe um e-mail válido.");
        if (repository.existsByEmailIgnoreCase(email)) throw new IllegalArgumentException("Este e-mail já está cadastrado.");
        Usuario usuario = new Usuario(); usuario.setNome(nome); usuario.setEmail(email); usuario.setTelefone(telefone);
        usuario.setSenhaHash(encoder.encode(senha)); usuario.setPerfil("CLIENTE");
        repository.save(usuario);
        return publicUser(usuario);
    }

    public Map<String, Object> login(Map<String, Object> body) {
        String email = text(body.get("email")).toLowerCase(Locale.ROOT);
        String senha = text(body.get("senha"));
        Usuario user = repository.findByEmailIgnoreCase(email).orElseThrow(() -> new IllegalArgumentException("E-mail ou senha incorretos."));
        if (!user.isAtivo() || !encoder.matches(senha, user.getSenhaHash())) throw new IllegalArgumentException("E-mail ou senha incorretos.");
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("token", jwtService.createToken(user.getEmail(), user.getPerfil()));
        response.put("usuario", publicUser(user));
        return response;
    }

    public Map<String, Object> publicUser(Usuario user) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", user.getId()); map.put("nome", user.getNome()); map.put("email", user.getEmail());
        map.put("telefone", user.getTelefone()); map.put("role", user.getPerfil()); map.put("perfil", user.getPerfil());
        map.put("cpf", user.getCpf()); map.put("cnh", user.getCnh()); map.put("ativo", user.isAtivo());
        return map;
    }

    private static String text(Object value) { return value == null ? "" : String.valueOf(value).trim(); }
}
