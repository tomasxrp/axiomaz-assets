package cl.axiomaz.assets.organizacion;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import cl.axiomaz.assets.TestcontainersConfiguration;
import cl.axiomaz.assets.organizacion.cliente.Cliente;
import cl.axiomaz.assets.organizacion.cliente.ClienteRepository;

import static org.mockito.Mockito.doReturn;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser
class OrganizacionTests {

    @Autowired
    MockMvc mvc;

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
        enviar("/api/clientes", "{\"nombre\":\"Uno\",\"codigo\":\"REP\"}").andExpect(status().isCreated());
        esperarError(enviar("/api/clientes", "{\"nombre\":\"Dos\",\"codigo\":\"rep\"}"), 409,
                "El código REP ya pertenece a otro cliente.");
    }

    /** Simula dos altas simultáneas: la revisión del servicio no ve la otra y decide la base. */
    @Test
    void siLaBaseRechazaElDuplicadoTambienResponde409() throws Exception {
        enviar("/api/clientes", "{\"nombre\":\"Uno\",\"codigo\":\"SIM\"}").andExpect(status().isCreated());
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
    void creaUnaSedeYApareceEnLaLista() throws Exception {
        Cliente cliente = clientes.save(Cliente.builder().nombre("Con sede").codigo("SED").build());
        enviar("/api/establecimientos", "{\"nombre\":\" Central \",\"clienteId\":\"" + cliente.getId() + "\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.nombre").value("Central"));
        mvc.perform(get("/api/establecimientos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].clienteId").value(hasItem(cliente.getId().toString())));
    }

    @Test
    void unaSedeDeUnClienteInexistenteResponde404() throws Exception {
        esperarError(enviar("/api/establecimientos", "{\"nombre\":\"Sede\",\"clienteId\":\"" + UUID.randomUUID() + "\"}"),
                404, "No encontramos el cliente.");
    }

    private ResultActions enviar(String ruta, String json) throws Exception {
        return mvc.perform(post(ruta).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private static void esperarError(ResultActions respuesta, int codigo, String detalle) throws Exception {
        respuesta.andExpect(status().is(codigo))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value(detalle));
    }
}
