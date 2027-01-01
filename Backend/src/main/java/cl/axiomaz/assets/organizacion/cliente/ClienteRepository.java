package cl.axiomaz.assets.organizacion.cliente;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ClienteRepository extends JpaRepository<Cliente, UUID> {

    boolean existsByCodigo(String codigo);

    /**
     * Bloquea la fila del cliente con SELECT ... FOR UPDATE.
     * Úsalo siempre que vayas a incrementar ultimo_correlativo,
     * así dos peticiones simultáneas no pueden leer el mismo valor.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Cliente c WHERE c.id = :id")
    Optional<Cliente> findByIdConBloqueo(@Param("id") UUID id);
}
