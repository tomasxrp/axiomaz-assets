package cl.axiomaz.assets.organizacion.establecimiento;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

// Consultas a la tabla establecimiento
public interface EstablecimientoRepository extends JpaRepository<Establecimiento, UUID> {
}
