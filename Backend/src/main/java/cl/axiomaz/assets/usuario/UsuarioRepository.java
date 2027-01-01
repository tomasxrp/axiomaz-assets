package cl.axiomaz.assets.usuario;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

// Consultas a la tabla usuario. Los correos se buscan ya limpios (Usuario.limpiarCorreo).
public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

    // Busca una cuenta por su correo
    Optional<Usuario> findByCorreo(String correo);

    // Trae todas las cuentas ordenadas por nombre
    List<Usuario> findAllByOrderByNombre();
}
