package com.streetcar.api.repository;
import com.streetcar.api.entity.Reserva;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ReservaRepository extends JpaRepository<Reserva, Long> { List<Reserva> findByUsuarioIdOrderByDataCriacaoDesc(Long usuarioId); }
