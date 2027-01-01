package cl.axiomaz.assets.usuario.dto;

import cl.axiomaz.assets.seguridad.Rol;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.util.List;
import java.util.UUID;

// Lo que llega al crear o editar una cuenta
public record UsuarioRequestDTO(
        @NotBlank(message = "La cuenta necesita un nombre.")
        String nombre,

        // Misma regla que usa el frontend: si guardamos un correo que no acepta, no le carga la lista
        @NotNull(message = "El correo es obligatorio.")
        @Pattern(regexp = "\\s*(?!\\.)(?!.*\\.\\.)[A-Za-z0-9_'+\\-.]*[A-Za-z0-9_+\\-]@([A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}\\s*",
                message = "Revisa el correo.")
        String correo,

        @NotNull(message = "Elige un rol.")
        Rol rol,

        @NotNull(message = "Indica las sedes de la cuenta.")
        List<@NotNull(message = "Hay una sede vacía.") UUID> sedesPermitidas,

        @NotNull(message = "Indica si la cuenta está activa.")
        Boolean activo
) {}
