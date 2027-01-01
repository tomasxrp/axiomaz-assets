package cl.axiomaz.assets.seguridad;

import cl.axiomaz.assets.comun.errores.SinSesionException;
import cl.axiomaz.assets.usuario.Usuario;
import cl.axiomaz.assets.usuario.UsuarioRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

// Sabe quién está usando el sistema
@Component
public class UsuarioActual {

    // Usa el repositorio y no UsuarioService, porque ese servicio también necesita saber quién es el usuario
    private final UsuarioRepository usuarioRepository;

    public UsuarioActual(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    // Trae la cuenta de la sesión. Siempre la lee de la base, así un cambio de rol
    // o una desactivación se nota al instante. El nombre de la sesión debe ser el correo.
    public Usuario obtener() {
        Authentication sesion = SecurityContextHolder.getContext().getAuthentication();
        if (sesion == null) {
            throw sinSesion();
        }
        return usuarioRepository.findByCorreo(Usuario.limpiarCorreo(sesion.getName()))
                .filter(Usuario::isActivo)
                .orElseThrow(UsuarioActual::sinSesion);
    }

    // El mismo error 401 para todos los casos
    private static SinSesionException sinSesion() {
        return new SinSesionException("Tu sesión terminó. Vuelve a ingresar.");
    }
}
