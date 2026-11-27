package com.streetcar.api.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "veiculos")
public class Veiculo {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120) private String nome;
    @Column(nullable = false, length = 40) private String categoria;
    private Integer ano;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal precoDia;
    @Column(length = 600) private String imagem;
    @Column(length = 1500) private String descricao;

    // disponivel significa ativo/publicado no catálogo. status representa a situação
    // operacional da contratação mais recente (DISPONIVEL, RESERVADO ou ALUGADO).
    @Column(nullable = false) private boolean disponivel = true;
    @Column(name = "status_operacional", length = 24) private String status = "DISPONIVEL";

    private Integer lugares = 5;
    @Column(length = 40) private String cambio = "Automático";
    @Column(length = 40) private String combustivel = "Flex";
    @Column(nullable = false) private boolean arCondicionado = true;

    public Long getId(){return id;} public void setId(Long id){this.id=id;}
    public String getNome(){return nome;} public void setNome(String nome){this.nome=nome;}
    public String getCategoria(){return categoria;} public void setCategoria(String categoria){this.categoria=categoria;}
    public Integer getAno(){return ano;} public void setAno(Integer ano){this.ano=ano;}
    public BigDecimal getPrecoDia(){return precoDia;} public void setPrecoDia(BigDecimal precoDia){this.precoDia=precoDia;}
    public String getImagem(){return imagem;} public void setImagem(String imagem){this.imagem=imagem;}
    public String getDescricao(){return descricao;} public void setDescricao(String descricao){this.descricao=descricao;}
    public boolean isDisponivel(){return disponivel;} public void setDisponivel(boolean disponivel){this.disponivel=disponivel;}
    public String getStatus(){
        if (status == null || status.isBlank()) return disponivel ? "DISPONIVEL" : "INATIVO";
        return status;
    }
    public void setStatus(String status){this.status=status;}
    public Integer getLugares(){return lugares;} public void setLugares(Integer lugares){this.lugares=lugares;}
    public String getCambio(){return cambio;} public void setCambio(String cambio){this.cambio=cambio;}
    public String getCombustivel(){return combustivel;} public void setCombustivel(String combustivel){this.combustivel=combustivel;}
    public boolean isArCondicionado(){return arCondicionado;} public void setArCondicionado(boolean arCondicionado){this.arCondicionado=arCondicionado;}
}
