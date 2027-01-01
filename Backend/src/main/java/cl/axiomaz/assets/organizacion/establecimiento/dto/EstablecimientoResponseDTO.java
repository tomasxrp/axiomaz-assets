package cl.axiomaz.assets.organizacion.establecimiento.dto;

import cl.axiomaz.assets.organizacion.establecimiento.Establecimiento;

import java.util.UUID;

// Lo que se responde de una sede
public record EstablecimientoResponseDTO(
        UUID id,
        String nombre,
        UUID clienteId
) {
    // Pasa de entidad a DTO
    public static EstablecimientoResponseDTO desde(Establecimiento e) {
        return new EstablecimientoResponseDTO(
                e.getId(),
                e.getNombre(),
                e.getCliente().getId()
        );
    }
}
