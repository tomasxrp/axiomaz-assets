package cl.axiomaz.assets.bitacora;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.not;
import static org.springframework.http.HttpMethod.PATCH;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.IllegalTransactionStateException;

import cl.axiomaz.assets.PruebaApi;
import cl.axiomaz.assets.organizacion.cliente.Cliente;
import cl.axiomaz.assets.organizacion.cliente.ClienteRepository;

class BitacoraTests extends PruebaApi {

    @Autowired
    ClienteRepository clientes;

    @Autowired
    Bitacora bitacora;

    @Autowired
    JdbcTemplate jdbc;

    String sede;

    @BeforeEach
    void preparar() throws Exception {
        Cliente cliente = clientes.findAll().stream().filter(c -> c.getCodigo().equals("BIT")).findFirst()
                .orElseGet(() -> clientes.save(Cliente.builder().nombre("Bit").codigo("BIT").build()));
        sede = crear("/api/establecimientos", "{\"nombre\":\"Norte\",\"clienteId\":\"" + cliente.getId() + "\"}");
    }

    @Test
    void anotaQuienHizoQueYLosCambios() throws Exception {
        String id = crear("/api/ubicaciones",
                "{\"sedeId\":\"" + sede + "\",\"padreId\":null,\"tipo\":\"sala\",\"nombre\":\"Sala 1\"}");
        enviar(ADMIN, PATCH, "/api/ubicaciones/" + id, "{\"nombre\":\"Sala 2\"}").andExpect(status().isOk());

        // Del más nuevo al más antiguo
        pedir(ADMIN, "/api/eventos").andExpect(status().isOk())
                .andExpect(jsonPath(de(id) + ".accion").value(contains("Renombró una ubicación", "Creó una ubicación")))
                .andExpect(jsonPath("$[0].usuario").value("Admin"))
                .andExpect(jsonPath("$[0].sedeId").value(sede))
                .andExpect(jsonPath("$[0].motivo").value(""))
                .andExpect(jsonPath("$[0].cambios[0].campo").value("Nombre"))
                .andExpect(jsonPath("$[0].cambios[0].antes").value("Sala 1"))
                .andExpect(jsonPath("$[0].cambios[0].despues").value("Sala 2"))
                .andExpect(jsonPath("$[1].cambios").value(empty()));
    }

    @Test
    void anotaLosCambiosDeUnaCuenta() throws Exception {
        String correo = correoNuevo();
        String id = crear("/api/usuarios", cuenta(correo, "TECNICO", true));
        enviar(ADMIN, PUT, "/api/usuarios/" + id, cuenta(correo, "SUPERVISOR", false)).andExpect(status().isOk());
        pedir(ADMIN, "/api/eventos")
                .andExpect(jsonPath("$[0].accion").value("Cambió permisos de una cuenta"))
                .andExpect(jsonPath("$[0].cambios[*].campo").value(contains("Rol", "Acceso")));
    }

    @Test
    void cadaPerfilVeLoQueLeToca() throws Exception {
        String supervisor = correoNuevo();
        String supervisorId = crear("/api/usuarios", cuenta(supervisor, "SUPERVISOR", true));
        String tecnico = correoNuevo();
        crear("/api/usuarios", cuenta(tecnico, "TECNICO", true));
        String sinSedes = correoNuevo();
        crear("/api/usuarios", cuenta(sinSedes, "SUPERVISOR", true).replace("\"" + sede + "\"", ""));

        // El supervisor ve lo de su sede, pero no lo que no tiene sede
        pedir(supervisor, "/api/eventos").andExpect(jsonPath(de(sede)).value(not(empty())))
                .andExpect(jsonPath(de(supervisorId)).value(empty()));
        pedir(ADMIN, "/api/eventos").andExpect(jsonPath(de(supervisorId)).value(not(empty())));
        // El técnico no tiene permiso de bitácora: solo vería eventos de activos
        pedir(tecnico, "/api/eventos").andExpect(status().isOk()).andExpect(jsonPath("$").value(empty()));
        pedir(sinSedes, "/api/eventos").andExpect(status().isOk()).andExpect(jsonPath("$").value(empty()));
    }

    @Test
    void siElCambioFallaNoQuedaEvento() throws Exception {
        int antes = contar();
        enviar(ADMIN, POST, "/api/clientes", "{\"nombre\":\"Otro\",\"codigo\":\"BIT\"}").andExpect(status().isConflict());
        assertThat(contar()).isEqualTo(antes);
        assertThatThrownBy(() -> bitacora.anotar(Evento.builder().build()))
                .isInstanceOf(IllegalTransactionStateException.class);
    }

    @Test
    void laAplicacionNoPuedeTocarLaHistoria() {
        for (String sql : new String[] { "update log_auditoria set motivo = 'x'", "delete from log_auditoria", "truncate log_auditoria" }) {
            assertThatThrownBy(() -> jdbc.execute(sql)).hasMessageContaining("permission denied");
        }
    }

    private int contar() {
        return jdbc.queryForObject("select count(*) from log_auditoria", Integer.class);
    }

    // Filtro para quedarse con los eventos de una sola cosa
    private static String de(String entidadId) {
        return "$[?(@.entidadId == '" + entidadId + "')]";
    }

    private String cuenta(String correo, String rol, boolean activo) {
        return """
                {"nombre":"Ana","correo":"%s","rol":"%s","sedesPermitidas":["%s"],"activo":%s}
                """.formatted(correo, rol, sede, activo);
    }
}
