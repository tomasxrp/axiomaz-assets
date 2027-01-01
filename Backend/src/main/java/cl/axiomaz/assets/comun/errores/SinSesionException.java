package cl.axiomaz.assets.comun.errores;

// Responde 401: no hay sesión, o la cuenta fue desactivada.
public class SinSesionException extends RuntimeException {

    public SinSesionException(String mensaje) {
        super(mensaje);
    }
}
