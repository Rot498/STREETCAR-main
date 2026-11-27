package com.streetcar.api.service;
import com.streetcar.api.entity.Usuario;
import com.streetcar.api.repository.UsuarioRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
@Service
public class CurrentUserService {
    private final UsuarioRepository users;
    public CurrentUserService(UsuarioRepository users) { this.users = users; }
    public Usuario get() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário não autenticado.");
        Usuario user = users.findByEmailIgnoreCase(auth.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário da sessão não encontrado."));
        if (!user.isAtivo()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Esta conta está inativa. Entre em contato com o suporte.");
        return user;
    }
}
