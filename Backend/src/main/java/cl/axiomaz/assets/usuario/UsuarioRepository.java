package cl.axiomaz.assets.usuario;

import cl.axiomaz.assets.seguridad.Rol;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

// Consultas a la tabla usuario. Los correos se buscan ya limpios (Usuario.limpiarCorreo).
public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

    // Busca una cuenta por su correo, con sus sedes de una vez
    @EntityGraph(attributePaths = "sedes")
    Optional<Usuario> findByCorreo(String correo);

    // Trae todas las cuentas ordenadas por nombre, con sus sedes
    @EntityGraph(attributePaths = "sedes")
    List<Usuario> findAllByOrderByNombre();

    // Trae las cuentas que tienen ese rol, con sus sedes
    @EntityGraph(attributePaths = "sedes")
    List<Usuario> findByRol(Rol rol);
}
