package com.streetcar.api.entity;
import jakarta.persistence.*;
@Entity
@Table(name = "usuarios")
public class Usuario {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, length = 120) private String nome;
    @Column(nullable = false, unique = true, length = 160) private String email;
    @Column(length = 25) private String telefone;
    @Column(nullable = false) private String senhaHash;
    @Column(nullable = false, length = 20) private String perfil = "CLIENTE";
    @Column(length = 20) private String cpf;
    @Column(length = 30) private String cnh;
    @Column(nullable = false) private boolean ativo = true;
    public Long getId(){return id;} public void setId(Long id){this.id=id;}
    public String getNome(){return nome;} public void setNome(String nome){this.nome=nome;}
    public String getEmail(){return email;} public void setEmail(String email){this.email=email;}
    public String getTelefone(){return telefone;} public void setTelefone(String telefone){this.telefone=telefone;}
    public String getSenhaHash(){return senhaHash;} public void setSenhaHash(String senhaHash){this.senhaHash=senhaHash;}
    public String getPerfil(){return perfil;} public void setPerfil(String perfil){this.perfil=perfil;}
    public String getCpf(){return cpf;} public void setCpf(String cpf){this.cpf=cpf;}
    public String getCnh(){return cnh;} public void setCnh(String cnh){this.cnh=cnh;}
    public boolean isAtivo(){return ativo;} public void setAtivo(boolean ativo){this.ativo=ativo;}
}
