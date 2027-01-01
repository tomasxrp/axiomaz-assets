package cl.axiomaz.assets.organizacion;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.empty;
import static org.springframework.http.HttpMethod.PATCH;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import cl.axiomaz.assets.PruebaApi;
import cl.axiomaz.assets.organizacion.cliente.Cliente;
import cl.axiomaz.assets.organizacion.cliente.ClienteRepository;

class UbicacionTests extends PruebaApi {

    private static final String RUTA = "/api/ubicaciones";
    private static final String REPETIDA = "Ya existe una ubicación con ese nombre en el mismo nivel.";

    @Autowired
    ClienteRepository clientes;

    String sedeA;
    String sedeB;
    String tecnicoA;

    // Dos sedes nuevas y un técnico que solo ve la primera
    @BeforeEach
    void preparar() throws Exception {
        Cliente cliente = clientes.findAll().stream().filter(c -> c.getCodigo().equals("UBI")).findFirst()
                .orElseGet(() -> clientes.save(Cliente.builder().nombre("Ubi").codigo("UBI").build()));
        sedeA = crear("/api/establecimientos", "{\"nombre\":\"A\",\"clienteId\":\"" + cliente.getId() + "\"}");
        sedeB = crear("/api/establecimientos", "{\"nombre\":\"B\",\"clienteId\":\"" + cliente.getId() + "\"}");
        tecnicoA = correoNuevo();
        crear("/api/usuarios", """
                {"nombre":"T","correo":"%s","rol":"TECNICO","sedesPermitidas":["%s"],"activo":true}
                """.formatted(tecnicoA, sedeA));
    }

    @Test
    void armaElArbolYCadaUnoVeSoloSuSede() throws Exception {
        pedir(tecnicoA, RUTA).andExpect(status().isOk()).andExpect(jsonPath("$").value(empty()));
        String edificio = crear(RUTA, ubicacion(sedeA, null, "edificio", "Central"));
        crear(RUTA, ubicacion(sedeB, null, "edificio", "Central"));
        enviar(tecnicoA, POST, RUTA, ubicacion(sedeA, edificio, "sala", " Sala 1 "))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.padreId").value(edificio))
                .andExpect(jsonPath("$.nombre").value("Sala 1"));
        pedir(tecnicoA, RUTA).andExpect(jsonPath("$[*].nombre").value(containsInAnyOrder("Central", "Sala 1")));
    }

    @Test
    void noRepiteNombresEnElMismoNivel() throws Exception {
        String edificio = crear(RUTA, ubicacion(sedeA, null, "edificio", "Pabellón"));
        esperarError(enviar(ADMIN, POST, RUTA, ubicacion(sedeA, null, "edificio", "PABELLON ")), 409, REPETIDA);
        // En otro nivel sí se puede
        String otra = crear(RUTA, ubicacion(sedeA, edificio, "piso", "Pabellón"));
        crear(RUTA, ubicacion(sedeA, edificio, "piso", "Piso 2"));
        esperarError(enviar(ADMIN, PATCH, RUTA + "/" + otra, "{\"nombre\":\"piso 2\"}"), 409, REPETIDA);
        // Cambiar solo las mayúsculas de una misma ubicación no choca consigo misma
        enviar(ADMIN, PATCH, RUTA + "/" + otra, "{\"nombre\":\"PABELLÓN\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("PABELLÓN"));
    }

    @Test
    void noSeTocaUnaSedeAjena() throws Exception {
        String ajena = crear(RUTA, ubicacion(sedeB, null, "edificio", "Ajeno"));
        esperarError(enviar(tecnicoA, POST, RUTA, ubicacion(sedeB, null, "sala", "X")), 404, "No encontramos esa sede.");
        esperarError(enviar(tecnicoA, PATCH, RUTA + "/" + ajena, "{\"nombre\":\"X\"}"), 404, "No encontramos la ubicación.");
        esperarError(enviar(tecnicoA, POST, RUTA, ubicacion(sedeA, ajena, "sala", "X")), 404,
                "No encontramos la ubicación superior en esa sede.");
    }

    @Test
    void validaDatosYPermiso() throws Exception {
        esperarError(enviar(ADMIN, POST, RUTA, ubicacion(sedeA, null, "bodega", "X")), 400,
                "El tipo debe ser edificio, piso o sala.");
        String director = correoNuevo();
        crear("/api/usuarios", """
                {"nombre":"D","correo":"%s","rol":"DIRECTOR","sedesPermitidas":["%s"],"activo":true}
                """.formatted(director, sedeA));
        esperarError(enviar(director, POST, RUTA, ubicacion(sedeA, null, "sala", "X")), 403,
                "Tu perfil no permite esta acción.");
    }

    // Arma el JSON de una ubicación
    private static String ubicacion(String sedeId, String padreId, String tipo, String nombre) {
        return """
                {"sedeId":"%s","padreId":%s,"tipo":"%s","nombre":"%s"}
                """.formatted(sedeId, padreId == null ? "null" : "\"" + padreId + "\"", tipo, nombre);
    }
}
