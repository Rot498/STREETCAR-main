package com.streetcar.api.controller;
import com.streetcar.api.service.UsuarioService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestController @RequestMapping("/api/auth")
public class AuthController {
    private final UsuarioService service;
    public AuthController(UsuarioService service) { this.service = service; }
    @PostMapping("/cadastro") @ResponseStatus(HttpStatus.CREATED) public Map<String,Object> register(@RequestBody Map<String,Object> body) { return service.register(body); }
    @PostMapping("/login") public Map<String,Object> login(@RequestBody Map<String,Object> body) { return service.login(body); }
}
