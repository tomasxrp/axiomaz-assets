package cl.axiomaz.assets.bitacora;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

// Consultas a la tabla log_auditoria. Solo guarda y lee: a propósito no tiene borrar.
public interface EventoRepository extends Repository<Evento, UUID> {

    // Guarda un evento nuevo
    Evento save(Evento evento);

    // Trae los eventos de esas sedes, del más nuevo al más antiguo.
    // conSinSede suma los que no tienen sede; soloActivos deja solo los de activos.
    @Query("""
            SELECT e FROM Evento e
            WHERE (e.establecimientoId IN :sedes OR (:conSinSede = true AND e.establecimientoId IS NULL))
              AND (:soloActivos = false OR e.entidad = 'activo')
            ORDER BY e.orden DESC
            """)
    List<Evento> buscarVisibles(@Param("sedes") Collection<UUID> sedes,
                                @Param("conSinSede") boolean conSinSede,
                                @Param("soloActivos") boolean soloActivos);
}
