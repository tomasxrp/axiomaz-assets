package cl.axiomaz.assets.organizacion.ubicacion.dto;

import jakarta.validation.constraints.NotBlank;

// Lo que llega al renombrar una ubicación
public record NombreRequestDTO(
        @NotBlank(message = "La ubicación necesita un nombre.")
        String nombre
) {}
