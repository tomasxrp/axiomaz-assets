package cl.axiomaz.assets.comun.errores;

// Responde 409: dato repetido, versión antigua o estado que ya cambió. El mensaje lo lee la persona.
public class ConflictoException extends RuntimeException {

    public ConflictoException(String mensaje) {
        super(mensaje);
    }
}
