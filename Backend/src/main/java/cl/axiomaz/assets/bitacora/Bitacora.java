package cl.axiomaz.assets.bitacora;

import cl.axiomaz.assets.bitacora.dto.EventoResponseDTO;
import cl.axiomaz.assets.organizacion.establecimiento.Establecimiento;
import cl.axiomaz.assets.seguridad.Permiso;
import cl.axiomaz.assets.seguridad.Rol;
import cl.axiomaz.assets.seguridad.UsuarioActual;
import cl.axiomaz.assets.usuario.Usuario;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

// Anota y muestra lo que pasa en el sistema
@Service
public class Bitacora {

    private final EventoRepository eventoRepository;
    private final UsuarioActual usuarioActual;

    public Bitacora(EventoRepository eventoRepository, UsuarioActual usuarioActual) {
        this.eventoRepository = eventoRepository;
        this.usuarioActual = usuarioActual;
    }

    // Guarda un evento y le agrega la fecha y quién lo hizo.
    // Exige una transacción abierta: si el cambio falla, el evento tampoco queda.
    @Transactional(propagation = Propagation.MANDATORY)
    public void anotar(Evento evento) {
        Usuario usuario = usuarioActual.obtener();
        eventoRepository.save(evento.toBuilder()
                .fecha(Instant.now())
                .usuarioId(usuario.getId())
                .usuarioNombre(usuario.getNombre())
                .build());
    }

    // Trae los eventos que puede ver el usuario, del más nuevo al más antiguo.
    // Sin el permiso de bitácora solo ve los de activos.
    @Transactional(readOnly = true)
    public List<EventoResponseDTO> listar() {
        Usuario usuario = usuarioActual.obtener();
        List<UUID> sedes = usuario.getSedes().stream().map(Establecimiento::getId).toList();
        return eventoRepository.buscarVisibles(
                        sedes,
                        usuario.getRol() == Rol.ADMIN,
                        !usuario.getRol().puede(Permiso.BITACORA))
                .stream()
                .map(EventoResponseDTO::desde)
                .toList();
    }
}
