package cl.axiomaz.assets.organizacion.establecimiento;

import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import cl.axiomaz.assets.bitacora.Bitacora;
import cl.axiomaz.assets.bitacora.Evento;
import cl.axiomaz.assets.comun.errores.NoEncontradoException;
import cl.axiomaz.assets.organizacion.cliente.ClienteService;
import cl.axiomaz.assets.organizacion.establecimiento.dto.EstablecimientoRequestDTO;
import cl.axiomaz.assets.organizacion.establecimiento.dto.EstablecimientoResponseDTO;
import cl.axiomaz.assets.seguridad.Acceso;
import cl.axiomaz.assets.seguridad.Permiso;
import cl.axiomaz.assets.seguridad.UsuarioActual;
import cl.axiomaz.assets.usuario.AlcanceService;

// Reglas de las sedes
@Service
public class EstablecimientoService {

    private final EstablecimientoRepository establecimientoRepository;
    private final ClienteService clienteService;
    private final AlcanceService alcanceService;
    private final UsuarioActual usuarioActual;
    private final Acceso acceso;
    private final Bitacora bitacora;

    public EstablecimientoService(EstablecimientoRepository establecimientoRepository, ClienteService clienteService,
                                  AlcanceService alcanceService, UsuarioActual usuarioActual, Acceso acceso,
                                  Bitacora bitacora) {
        this.establecimientoRepository = establecimientoRepository;
        this.clienteService = clienteService;
        this.alcanceService = alcanceService;
        this.usuarioActual = usuarioActual;
        this.acceso = acceso;
        this.bitacora = bitacora;
    }

    // Trae solo las sedes que puede ver el usuario
    @Transactional(readOnly = true)
    public List<EstablecimientoResponseDTO> listar() {
        return usuarioActual.obtener().getSedes()
                .stream()
                .map(EstablecimientoResponseDTO::desde)
                .toList();
    }

    // Trae todas las sedes, sin filtrar. Es para uso interno, no para responderle a alguien.
    @Transactional(readOnly = true)
    public List<Establecimiento> todas() {
        return establecimientoRepository.findAll();
    }

    // Busca una sede por id, o lanza 404 si no existe
    @Transactional(readOnly = true)
    public Establecimiento buscar(UUID id) {
        return establecimientoRepository.findById(id)
                .orElseThrow(() -> new NoEncontradoException("No encontramos esa sede."));
    }

    // Busca varias sedes por id, o lanza 404 si alguna no existe
    @Transactional(readOnly = true)
    public List<Establecimiento> buscarTodas(Collection<UUID> ids) {
        Set<UUID> sinRepetir = Set.copyOf(ids);
        List<Establecimiento> sedes = establecimientoRepository.findAllById(sinRepetir);
        if (sedes.size() != sinRepetir.size()) {
            throw new NoEncontradoException("No encontramos alguna de las sedes.");
        }
        return sedes;
    }

    // Crea una sede para un cliente que ya existe y se la muestra a los administradores
    @Transactional
    public EstablecimientoResponseDTO crear(EstablecimientoRequestDTO request) {
        acceso.exigir(Permiso.ADMINISTRAR);
        Establecimiento establecimiento = establecimientoRepository.save(
                Establecimiento.builder()
                        .nombre(request.nombre().strip())
                        .cliente(clienteService.buscar(request.clienteId()))
                        .build()
        );

        alcanceService.darAccesoALosAdmin(establecimiento);
        bitacora.anotar(Evento.builder()
                .accion("Creó una sede")
                .entidad("sede")
                .entidadId(establecimiento.getId().toString())
                .establecimientoId(establecimiento.getId())
                .referencia(establecimiento.getNombre())
                .build());

        return EstablecimientoResponseDTO.desde(establecimiento);
    }
}
