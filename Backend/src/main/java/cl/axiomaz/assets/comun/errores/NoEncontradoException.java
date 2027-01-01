package cl.axiomaz.assets.comun.errores;

/** Lo pedido no existe o pertenece a una sede sin acceso. Responde 404. El mensaje lo lee la persona. */
public class NoEncontradoException extends RuntimeException {

    public NoEncontradoException(String mensaje) {
        super(mensaje);
    }
}
