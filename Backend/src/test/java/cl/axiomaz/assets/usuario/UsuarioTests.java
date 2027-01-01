package cl.axiomaz.assets.usuario;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;

import cl.axiomaz.assets.PruebaApi;

class UsuarioTests extends PruebaApi {

    @Test
    void creaUnaCuentaYLimpiaSusDatos() throws Exception {
        String correo = correoNuevo();
        enviar(ADMIN, POST, "/api/usuarios", cuenta(" Ana ", " " + correo.toUpperCase() + " ", "TECNICO", true))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Ana"))
                .andExpect(jsonPath("$.correo").value(correo))
                .andExpect(jsonPath("$.claveHash").doesNotExist());
        pedir(ADMIN, "/api/usuarios").andExpect(status().isOk()).andExpect(jsonPath("$[*].correo").value(hasItem(correo)));
    }

    @Test
    void rechazaCorreosRepetidosODatosMalos() throws Exception {
        String correo = correoNuevo();
        crear("/api/usuarios", cuenta("Ana", correo, "TECNICO", true));
        esperarError(enviar(ADMIN, POST, "/api/usuarios", cuenta("Otra", correo.toUpperCase(), "TECNICO", true)), 409,
                "Ya existe una cuenta con ese correo.");
        esperarError(enviar(ADMIN, POST, "/api/usuarios", cuenta("Ana", "ana@colegio", "TECNICO", true)), 400,
                "Revisa el correo.");
        esperarError(enviar(ADMIN, POST, "/api/usuarios", cuenta("Ana", correoNuevo(), "JEFE", true)), 400,
                "Los datos enviados no tienen el formato esperado.");
    }

    @Test
    void soloElAdminManejaCuentas() throws Exception {
        String correo = correoNuevo();
        crear("/api/usuarios", cuenta("Sup", correo, "SUPERVISOR", true));
        esperarError(pedir(correo, "/api/usuarios"), 403, "Tu perfil no permite esta acción.");
        esperarError(enviar(correo, POST, "/api/usuarios", cuenta("Yo", correoNuevo(), "ADMIN", true)), 403,
                "Tu perfil no permite esta acción.");
    }

    @Test
    void unaCuentaDesactivadaPierdeElAccesoAlInstante() throws Exception {
        String correo = correoNuevo();
        String id = crear("/api/usuarios", cuenta("Otro admin", correo, "ADMIN", true));
        pedir(correo, "/api/usuarios").andExpect(status().isOk());
        enviar(ADMIN, PUT, "/api/usuarios/" + id, cuenta("Otro admin", correo, "ADMIN", false)).andExpect(status().isOk());
        esperarError(pedir(correo, "/api/usuarios"), 401, "Tu sesión terminó. Vuelve a ingresar.");
    }

    @Test
    void nadieSeQuitaSuPropioAcceso() throws Exception {
        String id = usuarios.findByCorreo(ADMIN).orElseThrow().getId().toString();
        for (String json : new String[] { cuenta("Admin", ADMIN, "ADMIN", false), cuenta("Admin", ADMIN, "TECNICO", true) }) {
            esperarError(enviar(ADMIN, PUT, "/api/usuarios/" + id, json), 400,
                    "No puedes quitarte tu propio acceso de administración.");
        }
    }

    @Test
    void unAdminPuedeCambiarSuPropioCorreo() throws Exception {
        String correo = correoNuevo();
        String id = crear("/api/usuarios", cuenta("Cambia", correo, "ADMIN", true));
        String nuevo = correoNuevo();
        enviar(correo, PUT, "/api/usuarios/" + id, cuenta("Cambia", nuevo, "ADMIN", true))
                .andExpect(status().isOk()).andExpect(jsonPath("$.correo").value(nuevo));
    }

    @Test
    void editarUnaCuentaInexistenteResponde404() throws Exception {
        esperarError(enviar(ADMIN, PUT, "/api/usuarios/" + UUID.randomUUID(), cuenta("X", correoNuevo(), "TECNICO", true)),
                404, "No encontramos la cuenta.");
    }

    // Arma el JSON de una cuenta
    private static String cuenta(String nombre, String correo, String rol, boolean activo) {
        return """
                {"nombre":"%s","correo":"%s","rol":"%s","sedesPermitidas":[],"activo":%s}
                """.formatted(nombre, correo, rol, activo);
    }
}
