package cl.axiomaz.assets.organizacion;

import static org.hamcrest.Matchers.hasItem;
import static org.mockito.Mockito.doReturn;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.ResultActions;

import cl.axiomaz.assets.PruebaApi;
import cl.axiomaz.assets.organizacion.cliente.ClienteRepository;

// Pruebas de clientes y sedes
class OrganizacionTests extends PruebaApi {

    @MockitoSpyBean
    ClienteRepository clientes;

    @Test
    void creaUnClienteYLimpiaSusDatos() throws Exception {
        enviar("/api/clientes", "{\"nombre\":\" Colegios \",\"codigo\":\" ca \"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Colegios"))
                .andExpect(jsonPath("$.codigo").value("CA"));
    }

    @Test
    void unCodigoRepetidoResponde409() throws Exception {
        crear("/api/clientes", "{\"nombre\":\"Uno\",\"codigo\":\"REP\"}");
        esperarError(enviar("/api/clientes", "{\"nombre\":\"Dos\",\"codigo\":\"rep\"}"), 409,
                "El código REP ya pertenece a otro cliente.");
    }

    // Simula dos altas a la vez: el servicio no ve la otra y decide la base
    @Test
    void siLaBaseRechazaElDuplicadoTambienResponde409() throws Exception {
        crear("/api/clientes", "{\"nombre\":\"Uno\",\"codigo\":\"SIM\"}");
        doReturn(false).when(clientes).existsByCodigo("SIM");
        esperarError(enviar("/api/clientes", "{\"nombre\":\"Dos\",\"codigo\":\"SIM\"}"), 409,
                "Ese dato ya está registrado.");
    }

    @Test
    void losDatosInvalidosResponden400EnEspanol() throws Exception {
        esperarError(enviar("/api/clientes", "{\"nombre\":\" \",\"codigo\":\"A1\"}"), 400,
                "El cliente necesita un nombre. El código debe tener entre 2 y 4 letras, sin tildes ni ñ.");
        esperarError(enviar("/api/clientes", "{\"nombre\":\"Uno\"}"), 400, "El código es obligatorio.");
        esperarError(enviar("/api/clientes", "{mal"), 400, "Los datos enviados no tienen el formato esperado.");
        esperarError(enviar("/api/establecimientos", "{\"nombre\":\"\"}"), 400,
                "El cliente es obligatorio. El nombre de la sede es obligatorio.");
        esperarError(enviar("/api/establecimientos", "{\"nombre\":\"Sede\",\"clienteId\":\"abc\"}"), 400,
                "Los datos enviados no tienen el formato esperado.");
    }

    @Test
    void unaSedeNuevaLaVenLosAdmin() throws Exception {
        String clienteId = crear("/api/clientes", "{\"nombre\":\"Con sede\",\"codigo\":\"SED\"}");
        String sedeId = crear("/api/establecimientos", sede(" Central ", clienteId));
        pedir(ADMIN, "/api/establecimientos")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == '" + sedeId + "')].nombre").value("Central"))
                .andExpect(jsonPath("$[*].clienteId").value(hasItem(clienteId)));
    }

    @Test
    void unaSedeDeUnClienteInexistenteResponde404() throws Exception {
        esperarError(enviar("/api/establecimientos", sede("Sede", UUID.randomUUID().toString())), 404,
                "No encontramos el cliente.");
    }

    private ResultActions enviar(String ruta, String json) throws Exception {
        return enviar(ADMIN, POST, ruta, json);
    }

    private static String sede(String nombre, String clienteId) {
        return "{\"nombre\":\"" + nombre + "\",\"clienteId\":\"" + clienteId + "\"}";
    }
}
