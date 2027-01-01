package cl.axiomaz.assets.organizacion.cliente;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ClienteRepository extends JpaRepository<Cliente, String> {

    Cliente findByCodigo(String codigo);
    boolean existsByCodigo(String codigo);
}
