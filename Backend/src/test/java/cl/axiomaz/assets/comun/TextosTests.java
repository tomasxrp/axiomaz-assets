package cl.axiomaz.assets.comun;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TextosTests {

    @Test
    void normalizaIgualQueElFrontend() {
        assertThat(Textos.normalizar("  Pabellón Ñandú ")).isEqualTo("pabellon nandu");
    }
}
