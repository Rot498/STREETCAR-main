package com.streetcar.api.repository;
import com.streetcar.api.entity.Veiculo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface VeiculoRepository extends JpaRepository<Veiculo, Long> { List<Veiculo> findByDisponivelTrue(); }
