package cl.axiomaz.assets.organizacion.establecimiento.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

// Lo que llega al crear una sede
public record EstablecimientoRequestDTO(
    @NotBlank(message = "El nombre de la sede es obligatorio.")
    String nombre, 

    @NotNull(message = "El cliente es obligatorio.")
    UUID clienteId
) {}
