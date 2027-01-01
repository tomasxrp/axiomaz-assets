package cl.axiomaz.assets.comun.errores;

// Responde 403: el rol de la persona no permite la acción.
public class SinPermisoException extends RuntimeException {

    public SinPermisoException(String mensaje) {
        super(mensaje);
    }
}
