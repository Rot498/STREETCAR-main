package com.streetcar.api.entity;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
@Entity @Table(name = "pagamentos")
public class Pagamento {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false, fetch = FetchType.EAGER) @JoinColumn(name = "reserva_id") private Reserva reserva;
    @Column(nullable = false, length = 30) private String status = "PENDING";
    @Column(length = 100) private String preferenceId;
    @Column(length = 30) private String metodoEscolhido;
    @Column(length = 100) private String providerPaymentId;
    @Column(length = 800) private String initPoint;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal valor;
    @Column(nullable = false) private LocalDateTime criadoEm = LocalDateTime.now();
    public Long getId(){return id;} public void setId(Long id){this.id=id;}
    public Reserva getReserva(){return reserva;} public void setReserva(Reserva reserva){this.reserva=reserva;}
    public String getStatus(){return status;} public void setStatus(String status){this.status=status;}
    public String getPreferenceId(){return preferenceId;} public void setPreferenceId(String preferenceId){this.preferenceId=preferenceId;}
    public String getMetodoEscolhido(){return metodoEscolhido;} public void setMetodoEscolhido(String metodoEscolhido){this.metodoEscolhido=metodoEscolhido;}
    public String getProviderPaymentId(){return providerPaymentId;} public void setProviderPaymentId(String providerPaymentId){this.providerPaymentId=providerPaymentId;}
    public String getInitPoint(){return initPoint;} public void setInitPoint(String initPoint){this.initPoint=initPoint;}
    public BigDecimal getValor(){return valor;} public void setValor(BigDecimal valor){this.valor=valor;}
    public LocalDateTime getCriadoEm(){return criadoEm;} public void setCriadoEm(LocalDateTime criadoEm){this.criadoEm=criadoEm;}
}
