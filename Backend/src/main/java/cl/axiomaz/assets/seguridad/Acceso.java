package cl.axiomaz.assets.seguridad;

import cl.axiomaz.assets.comun.errores.SinPermisoException;
import cl.axiomaz.assets.usuario.Usuario;
import org.springframework.stereotype.Component;

// Revisa si la persona puede hacer algo. Lo usan todos los servicios.
@Component
public class Acceso {

    private final UsuarioActual usuarioActual;

    public Acceso(UsuarioActual usuarioActual) {
        this.usuarioActual = usuarioActual;
    }

    // Si el rol no tiene el permiso lanza 403. Si lo tiene, devuelve el usuario.
    public Usuario exigir(Permiso permiso) {
        Usuario usuario = usuarioActual.obtener();
        if (!usuario.getRol().puede(permiso)) {
            throw new SinPermisoException("Tu perfil no permite esta acción.");
        }
        return usuario;
    }
}
