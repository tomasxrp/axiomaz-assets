package cl.axiomaz.assets.organizacion.ubicacion;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

// Consultas a la tabla ubicacion
public interface UbicacionRepository extends JpaRepository<Ubicacion, UUID> {

    // Trae las ubicaciones de varias sedes, ordenadas por nombre
    List<Ubicacion> findByEstablecimientoIdInOrderByNombre(Collection<UUID> sedes);

    // Trae las que se llaman igual dentro de una sede, en cualquier nivel
    List<Ubicacion> findByEstablecimientoIdAndNombreNorm(UUID sedeId, String nombreNorm);
}
