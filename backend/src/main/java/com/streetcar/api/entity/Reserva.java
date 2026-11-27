package com.streetcar.api.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "reservas")
public class Reserva {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false, fetch = FetchType.EAGER) @JoinColumn(name = "usuario_id") private Usuario usuario;
    @Column(nullable = false, length = 48) private String status;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal total;
    @Column(nullable = false) private LocalDateTime dataCriacao = LocalDateTime.now();
    @Lob @Column(nullable = false) private String itensJson;
    @Column(name = "tipo_contratacao", length = 16) private String tipoContratacao = "ALUGAR";
    @Column(name = "pagamento_demonstracao") private Boolean demonstracao = false;

    public Long getId(){return id;} public void setId(Long id){this.id=id;}
    public Usuario getUsuario(){return usuario;} public void setUsuario(Usuario usuario){this.usuario=usuario;}
    public String getStatus(){return status;} public void setStatus(String status){this.status=status;}
    public BigDecimal getTotal(){return total;} public void setTotal(BigDecimal total){this.total=total;}
    public LocalDateTime getDataCriacao(){return dataCriacao;} public void setDataCriacao(LocalDateTime dataCriacao){this.dataCriacao=dataCriacao;}
    public String getItensJson(){return itensJson;} public void setItensJson(String itensJson){this.itensJson=itensJson;}
    public String getTipoContratacao(){return tipoContratacao == null || tipoContratacao.isBlank() ? "ALUGAR" : tipoContratacao;}
    public void setTipoContratacao(String tipoContratacao){this.tipoContratacao=tipoContratacao;}
    public boolean isDemonstracao(){return Boolean.TRUE.equals(demonstracao);}
    public void setDemonstracao(boolean demonstracao){this.demonstracao=demonstracao;}
}
