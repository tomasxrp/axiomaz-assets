package cl.axiomaz.assets.comun.errores;

// Responde 400: un dato que no cumple una regla del servicio. El mensaje lo lee la persona.
public class DatoInvalidoException extends RuntimeException {

    public DatoInvalidoException(String mensaje) {
        super(mensaje);
    }
}
