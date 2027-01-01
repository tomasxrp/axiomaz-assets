package cl.axiomaz.assets.usuario;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItems;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;

import cl.axiomaz.assets.PruebaApi;

// Cada persona ve solo lo de sus sedes
class AlcanceTests extends PruebaApi {

    @Test
    void cadaUnoVeSoloSusSedesYClientes() throws Exception {
        String clienteA = crear("/api/clientes", "{\"nombre\":\"A\",\"codigo\":\"ALA\"}");
        String clienteB = crear("/api/clientes", "{\"nombre\":\"B\",\"codigo\":\"ALB\"}");
        String sedeA = crear("/api/establecimientos", "{\"nombre\":\"A1\",\"clienteId\":\"" + clienteA + "\"}");
        String sedeB = crear("/api/establecimientos", "{\"nombre\":\"B1\",\"clienteId\":\"" + clienteB + "\"}");

        String correo = correoNuevo();
        String id = crear("/api/usuarios", cuenta(correo, "TECNICO", sedeA));
        pedir(correo, "/api/establecimientos").andExpect(jsonPath("$[*].id").value(contains(sedeA)));
        pedir(correo, "/api/clientes").andExpect(jsonPath("$[*].id").value(contains(clienteA)));

        // Al cambiarle la sede, el cambio se nota de inmediato
        enviar(ADMIN, PUT, "/api/usuarios/" + id, cuenta(correo, "TECNICO", sedeB)).andExpect(status().isOk())
                .andExpect(jsonPath("$.sedesPermitidas").value(contains(sedeB)));
        pedir(correo, "/api/establecimientos").andExpect(jsonPath("$[*].id").value(contains(sedeB)));

        // Un ADMIN las recibe todas aunque no se las manden
        enviar(ADMIN, POST, "/api/usuarios", cuenta(correoNuevo(), "ADMIN", sedeA)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.sedesPermitidas").value(hasItems(sedeA, sedeB)));
    }

    @Test
    void soloElAdminCreaClientesYSedes() throws Exception {
        String correo = correoNuevo();
        crear("/api/usuarios", "{\"nombre\":\"S\",\"correo\":\"" + correo + "\",\"rol\":\"SUPERVISOR\",\"sedesPermitidas\":[],\"activo\":true}");
        esperarError(enviar(correo, POST, "/api/clientes", "{\"nombre\":\"X\",\"codigo\":\"NOP\"}"), 403,
                "Tu perfil no permite esta acción.");
        esperarError(enviar(correo, POST, "/api/establecimientos", "{\"nombre\":\"X\",\"clienteId\":\"" + UUID.randomUUID() + "\"}"),
                403, "Tu perfil no permite esta acción.");
    }

    @Test
    void unaSedeInexistenteResponde404() throws Exception {
        esperarError(enviar(ADMIN, POST, "/api/usuarios", cuenta(correoNuevo(), "TECNICO", UUID.randomUUID().toString())),
                404, "No encontramos alguna de las sedes.");
    }

    // Arma el JSON de una cuenta con una sola sede
    private static String cuenta(String correo, String rol, String sedeId) {
        return """
                {"nombre":"Ana","correo":"%s","rol":"%s","sedesPermitidas":["%s"],"activo":true}
                """.formatted(correo, rol, sedeId);
    }
}
