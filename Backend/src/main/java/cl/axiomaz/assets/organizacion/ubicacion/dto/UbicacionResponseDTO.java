package cl.axiomaz.assets.organizacion.ubicacion.dto;

import cl.axiomaz.assets.organizacion.ubicacion.Ubicacion;

import java.util.UUID;

// Lo que se responde de una ubicación
public record UbicacionResponseDTO(
        UUID id,
        UUID sedeId,
        UUID padreId,
        String tipo,
        String nombre
) {
    // Pasa de entidad a DTO
    public static UbicacionResponseDTO desde(Ubicacion ubicacion) {
        return new UbicacionResponseDTO(
                ubicacion.getId(),
                ubicacion.getEstablecimiento().getId(),
                ubicacion.getPadreId(),
                ubicacion.getTipo(),
                ubicacion.getNombre()
        );
    }
}
