package cl.axiomaz.assets.organizacion.establecimiento;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface EstablecimientoRepository extends JpaRepository<Establecimiento, UUID> {
}
