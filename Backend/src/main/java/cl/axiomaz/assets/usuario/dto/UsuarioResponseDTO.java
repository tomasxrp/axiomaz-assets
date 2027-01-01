package cl.axiomaz.assets.usuario.dto;

import cl.axiomaz.assets.seguridad.Rol;
import cl.axiomaz.assets.usuario.Usuario;

import java.util.UUID;

// Lo que se responde de una cuenta. La clave nunca va aquí.
public record UsuarioResponseDTO(
        UUID id,
        String nombre,
        String correo,
        Rol rol,
        boolean activo
) {
    // Pasa de entidad a DTO
    public static UsuarioResponseDTO desde(Usuario usuario) {
        return new UsuarioResponseDTO(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getCorreo(),
                usuario.getRol(),
                usuario.isActivo()
        );
    }
}
