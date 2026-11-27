package com.streetcar.api.repository;
import com.streetcar.api.entity.Pagamento;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;
public interface PagamentoRepository extends JpaRepository<Pagamento, Long> {
    Optional<Pagamento> findFirstByPreferenceId(String preferenceId);
    Optional<Pagamento> findFirstByProviderPaymentId(String providerPaymentId);
    Optional<Pagamento> findFirstByReservaIdOrderByIdDesc(Long reservaId);
    List<Pagamento> findByReservaIdOrderByIdDesc(Long reservaId);
}
