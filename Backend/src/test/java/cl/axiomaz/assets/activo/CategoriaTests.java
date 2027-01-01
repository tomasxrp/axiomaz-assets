package cl.axiomaz.assets.activo;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import cl.axiomaz.assets.PruebaApi;
import cl.axiomaz.assets.activo.categoria.Categoria;
import cl.axiomaz.assets.activo.categoria.CategoriaRepository;

class CategoriaTests extends PruebaApi {

    @Autowired
    CategoriaRepository categorias;

    // Lee el catálogo del frontend para avisar si alguien cambia un lado y no el otro
    @Test
    void tieneLasMismasCategoriasQueElFrontend() throws Exception {
        String catalogo = Files.readString(Path.of("../Frontend/src/dominio/catalogo.ts"));
        List<String> esperadas = Pattern.compile("nombre: '([^']+)', tipo: '([^']+)', vidaUtil: (\\w+)").matcher(catalogo)
                .results().map(c -> c.group(1) + "|" + c.group(2) + "|" + c.group(3)).toList();
        assertThat(esperadas).hasSize(8);
        assertThat(categorias.findAllByOrderById())
                .extracting(c -> c.getNombre() + "|" + c.getTipo() + "|" + c.getVidaUtilAnios())
                .containsExactlyElementsOf(esperadas);
    }

    @Test
    void guardaLosAtributosDeCadaCategoria() {
        Categoria redes = categorias.findByNombre("Redes").orElseThrow();
        assertThat(redes.getEsquemaAtributos()).containsExactly("ip", "mac", "puertos", "firmware", "conectadoA");
        assertThat(categorias.findByNombre("Periféricos y repuestos").orElseThrow().getEsquemaAtributos()).isEmpty();
        assertThat(categorias.findByNombre("No existe")).isEmpty();
    }
}
