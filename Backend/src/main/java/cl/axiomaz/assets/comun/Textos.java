package cl.axiomaz.assets.comun;

import java.text.Normalizer;
import java.util.Locale;

// Ayudas para trabajar con textos
public final class Textos {

    private Textos() {
    }

    // Quita tildes, mayúsculas y espacios de los extremos, para comparar.
    // Hace lo mismo que normalizar() del frontend.
    public static String normalizar(String texto) {
        return Normalizer.normalize(texto, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .strip();
    }
}
