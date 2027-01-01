package cl.axiomaz.assets.comun.errores;

// Responde 404: no existe, o es de una sede sin acceso. El mensaje lo lee la persona.
public class NoEncontradoException extends RuntimeException {

    public NoEncontradoException(String mensaje) {
        super(mensaje);
    }
}
