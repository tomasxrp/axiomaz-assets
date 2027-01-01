package cl.axiomaz.assets;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import com.jayway.jsonpath.JsonPath;

import cl.axiomaz.assets.seguridad.Rol;
import cl.axiomaz.assets.usuario.Usuario;
import cl.axiomaz.assets.usuario.UsuarioRepository;

// Base de las pruebas de rutas: trae un administrador creado y atajos para llamar a la API
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
public abstract class PruebaApi {

    protected static final String ADMIN = "admin@axiomaz.cl";

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected UsuarioRepository usuarios;

    // Crea el administrador la primera vez
    @BeforeEach
    void crearAdmin() {
        if (usuarios.findByCorreo(ADMIN).isEmpty()) {
            usuarios.save(Usuario.builder().nombre("Admin").correo(ADMIN).rol(Rol.ADMIN).build());
        }
    }

    // Hace un GET con la sesión de ese correo
    protected ResultActions pedir(String correo, String ruta) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get(ruta).with(user(correo)));
    }

    // Hace un POST, PUT o PATCH con la sesión de ese correo
    protected ResultActions enviar(String correo, HttpMethod metodo, String ruta, String json) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.request(metodo, ruta).with(user(correo)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    // Crea algo como administrador y devuelve su id
    protected String crear(String ruta, String json) throws Exception {
        String respuesta = enviar(ADMIN, HttpMethod.POST, ruta, json)
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(respuesta, "$.id");
    }

    // Un correo distinto en cada llamada, para que las pruebas no choquen
    protected static String correoNuevo() {
        return "p" + UUID.randomUUID() + "@colegio.cl";
    }

    // Revisa el código y el mensaje de un error
    protected static void esperarError(ResultActions respuesta, int codigo, String detalle) throws Exception {
        respuesta.andExpect(status().is(codigo))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value(detalle));
    }
}
