package cl.axiomaz.assets.bitacora.dto;

import cl.axiomaz.assets.bitacora.Evento;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

// Lo que se responde de un evento
public record EventoResponseDTO(
        UUID id,
        Instant fecha,
        String usuario,
        String accion,
        String entidad,
        String entidadId,
        UUID sedeId,
        String referencia,
        List<CambioDTO> cambios,
        String motivo
) {
    // Pasa de entidad a DTO
    public static EventoResponseDTO desde(Evento evento) {
        return new EventoResponseDTO(
                evento.getId(),
                evento.getFecha(),
                evento.getUsuarioNombre(),
                evento.getAccion(),
                evento.getEntidad(),
                evento.getEntidadId(),
                evento.getEstablecimientoId(),
                evento.getReferencia(),
                evento.getCambios(),
                evento.getMotivo()
        );
    }
}
