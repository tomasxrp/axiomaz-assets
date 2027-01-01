package cl.axiomaz.assets.comun.errores;

/** Dato duplicado, versión antigua o estado que ya cambió. Responde 409. El mensaje lo lee la persona. */
public class ConflictoException extends RuntimeException {

    public ConflictoException(String mensaje) {
        super(mensaje);
    }
}
