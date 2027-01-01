package cl.axiomaz.assets.organizacion.ubicacion.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.util.UUID;

// Lo que llega al crear una ubicación
public record UbicacionRequestDTO(
        @NotNull(message = "La sede es obligatoria.")
        UUID sedeId,

        // En null si va en el primer nivel
        UUID padreId,

        @NotNull(message = "El tipo es obligatorio.")
        @Pattern(regexp = "edificio|piso|sala", message = "El tipo debe ser edificio, piso o sala.")
        String tipo,

        @NotBlank(message = "La ubicación necesita un nombre.")
        String nombre
) {}
