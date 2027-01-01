package cl.axiomaz.assets.organizacion.cliente;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

// Consultas a la tabla cliente
public interface ClienteRepository extends JpaRepository<Cliente, UUID> {

    // Dice si ya hay un cliente con ese código
    boolean existsByCodigo(String codigo);

    // Busca el cliente y bloquea su fila hasta terminar la transacción,
    // así dos peticiones a la vez no leen el mismo correlativo
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Cliente c WHERE c.id = :id")
    Optional<Cliente> findByIdConBloqueo(@Param("id") UUID id);
}
