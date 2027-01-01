package cl.axiomaz.assets.organizacion.ubicacion;

import cl.axiomaz.assets.comun.Textos;
import cl.axiomaz.assets.comun.errores.ConflictoException;
import cl.axiomaz.assets.comun.errores.NoEncontradoException;
import cl.axiomaz.assets.organizacion.establecimiento.Establecimiento;
import cl.axiomaz.assets.organizacion.establecimiento.EstablecimientoService;
import cl.axiomaz.assets.organizacion.ubicacion.dto.NombreRequestDTO;
import cl.axiomaz.assets.organizacion.ubicacion.dto.UbicacionRequestDTO;
import cl.axiomaz.assets.organizacion.ubicacion.dto.UbicacionResponseDTO;
import cl.axiomaz.assets.seguridad.Acceso;
import cl.axiomaz.assets.seguridad.Permiso;
import cl.axiomaz.assets.seguridad.UsuarioActual;
import cl.axiomaz.assets.usuario.Usuario;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

// Reglas de las ubicaciones
@Service
public class UbicacionService {

    private final UbicacionRepository ubicacionRepository;
    private final EstablecimientoService establecimientoService;
    private final UsuarioActual usuarioActual;
    private final Acceso acceso;

    public UbicacionService(UbicacionRepository ubicacionRepository, EstablecimientoService establecimientoService,
                            UsuarioActual usuarioActual, Acceso acceso) {
        this.ubicacionRepository = ubicacionRepository;
        this.establecimientoService = establecimientoService;
        this.usuarioActual = usuarioActual;
        this.acceso = acceso;
    }

    // Trae las ubicaciones de las sedes que puede ver el usuario
    @Transactional(readOnly = true)
    public List<UbicacionResponseDTO> listar() {
        List<UUID> sedes = usuarioActual.obtener().getSedes().stream().map(Establecimiento::getId).toList();
        return ubicacionRepository.findByEstablecimientoIdInOrderByNombre(sedes)
                .stream()
                .map(UbicacionResponseDTO::desde)
                .toList();
    }

    // Crea una ubicación en una sede, suelta o dentro de otra
    @Transactional
    public UbicacionResponseDTO crear(UbicacionRequestDTO request) {
        acceso.exigir(Permiso.OPERAR);
        acceso.exigirSede(request.sedeId());

        Establecimiento sede = establecimientoService.buscar(request.sedeId());
        Ubicacion padre = request.padreId() == null ? null : buscarPadre(request.padreId(), request.sedeId());
        revisarNombreLibre(request.sedeId(), request.padreId(), request.nombre(), null);

        Ubicacion ubicacion = ubicacionRepository.save(
                new Ubicacion(sede, padre, request.tipo(), request.nombre()));

        return UbicacionResponseDTO.desde(ubicacion);
    }

    // Cambia el nombre de una ubicación
    @Transactional
    public UbicacionResponseDTO renombrar(UUID id, NombreRequestDTO request) {
        Usuario usuario = acceso.exigir(Permiso.OPERAR);
        // Si es de una sede ajena responde lo mismo que si no existiera
        Ubicacion ubicacion = ubicacionRepository.findById(id)
                .filter(encontrada -> usuario.tieneSede(encontrada.getEstablecimiento().getId()))
                .orElseThrow(() -> new NoEncontradoException("No encontramos la ubicación."));

        revisarNombreLibre(ubicacion.getEstablecimiento().getId(), ubicacion.getPadreId(), request.nombre(), id);
        ubicacion.renombrar(request.nombre());

        return UbicacionResponseDTO.desde(ubicacionRepository.save(ubicacion));
    }

    // Busca la ubicación de arriba, que debe ser de la misma sede
    private Ubicacion buscarPadre(UUID padreId, UUID sedeId) {
        return ubicacionRepository.findById(padreId)
                .filter(padre -> padre.getEstablecimiento().getId().equals(sedeId))
                .orElseThrow(() -> new NoEncontradoException("No encontramos la ubicación superior en esa sede."));
    }

    // Lanza 409 si ya hay otra con ese nombre en el mismo nivel. Al crear, idPropio va en null.
    private void revisarNombreLibre(UUID sedeId, UUID padreId, String nombre, UUID idPropio) {
        boolean repetido = ubicacionRepository.findByEstablecimientoIdAndNombreNorm(sedeId, Textos.normalizar(nombre))
                .stream()
                .anyMatch(otra -> Objects.equals(otra.getPadreId(), padreId) && !otra.getId().equals(idPropio));
        if (repetido) {
            throw new ConflictoException("Ya existe una ubicación con ese nombre en el mismo nivel.");
        }
    }
}
