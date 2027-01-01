package cl.axiomaz.assets.usuario;

import cl.axiomaz.assets.bitacora.Bitacora;
import cl.axiomaz.assets.bitacora.Evento;
import cl.axiomaz.assets.bitacora.dto.CambioDTO;
import cl.axiomaz.assets.comun.errores.ConflictoException;
import cl.axiomaz.assets.comun.errores.DatoInvalidoException;
import cl.axiomaz.assets.comun.errores.NoEncontradoException;
import cl.axiomaz.assets.organizacion.establecimiento.Establecimiento;
import cl.axiomaz.assets.organizacion.establecimiento.EstablecimientoService;
import cl.axiomaz.assets.seguridad.Acceso;
import cl.axiomaz.assets.seguridad.Permiso;
import cl.axiomaz.assets.seguridad.Rol;
import cl.axiomaz.assets.usuario.dto.UsuarioRequestDTO;
import cl.axiomaz.assets.usuario.dto.UsuarioResponseDTO;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

// Reglas de las cuentas
@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final EstablecimientoService establecimientoService;
    private final Acceso acceso;
    private final Bitacora bitacora;

    public UsuarioService(UsuarioRepository usuarioRepository, EstablecimientoService establecimientoService,
                          Acceso acceso, Bitacora bitacora) {
        this.usuarioRepository = usuarioRepository;
        this.establecimientoService = establecimientoService;
        this.acceso = acceso;
        this.bitacora = bitacora;
    }

    // Trae todas las cuentas, también las desactivadas
    @Transactional(readOnly = true)
    public List<UsuarioResponseDTO> listar() {
        acceso.exigir(Permiso.ADMINISTRAR);
        return usuarioRepository.findAllByOrderByNombre()
                .stream()
                .map(UsuarioResponseDTO::desde)
                .toList();
    }

    // Crea una cuenta nueva, con un correo que no esté usado
    @Transactional
    public UsuarioResponseDTO crear(UsuarioRequestDTO request) {
        acceso.exigir(Permiso.ADMINISTRAR);
        String correo = Usuario.limpiarCorreo(request.correo());
        revisarCorreoLibre(correo, null);

        Usuario usuario = usuarioRepository.save(
                Usuario.builder()
                        .nombre(request.nombre().strip())
                        .correo(correo)
                        .rol(request.rol())
                        .activo(request.activo())
                        .sedes(sedesPara(request))
                        .build()
        );

        anotar("Creó una cuenta", usuario.getId(), usuario.getNombre(), List.of());

        return UsuarioResponseDTO.desde(usuario);
    }

    // Cambia los datos de una cuenta
    @Transactional
    public UsuarioResponseDTO actualizar(UUID id, UsuarioRequestDTO request) {
        Usuario yo = acceso.exigir(Permiso.ADMINISTRAR);
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new NoEncontradoException("No encontramos la cuenta."));

        // Así siempre queda al menos un administrador
        if (usuario.getId().equals(yo.getId()) && (!request.activo() || request.rol() != yo.getRol())) {
            throw new DatoInvalidoException("No puedes quitarte tu propio acceso de administración.");
        }

        String correo = Usuario.limpiarCorreo(request.correo());
        revisarCorreoLibre(correo, id);

        Set<Establecimiento> sedes = sedesPara(request);

        // Se anota antes de cambiar los datos: si alguien cambia su propio correo,
        // después ya no lo encontraríamos con el de su sesión
        anotar("Cambió permisos de una cuenta", id, request.nombre().strip(), cambios(usuario, request, sedes));

        usuario.setNombre(request.nombre().strip());
        usuario.setCorreo(correo);
        usuario.setRol(request.rol());
        usuario.setActivo(request.activo());
        usuario.setSedes(sedes);

        return UsuarioResponseDTO.desde(usuarioRepository.save(usuario));
    }

    // Compara la cuenta con lo que llegó y deja solo lo que cambió
    private static List<CambioDTO> cambios(Usuario usuario, UsuarioRequestDTO request, Set<Establecimiento> sedes) {
        return Stream.of(
                        new CambioDTO("Rol", usuario.getRol().name(), request.rol().name()),
                        new CambioDTO("Acceso", textoAcceso(usuario.isActivo()), textoAcceso(request.activo())),
                        new CambioDTO("Sedes", String.valueOf(usuario.getSedes().size()), String.valueOf(sedes.size())))
                .filter(cambio -> !cambio.antes().equals(cambio.despues()))
                .toList();
    }

    // Cómo se lee el acceso en la bitácora
    private static String textoAcceso(boolean activo) {
        return activo ? "Activo" : "Desactivado";
    }

    // Deja en la bitácora lo que se hizo con la cuenta. Va sin sede, así que solo lo ve el ADMIN.
    private void anotar(String accion, UUID id, String nombre, List<CambioDTO> cambios) {
        bitacora.anotar(Evento.builder()
                .accion(accion)
                .entidad("usuario")
                .entidadId(id.toString())
                .referencia(nombre)
                .cambios(cambios)
                .build());
    }

    // Busca las sedes que le tocan a la cuenta. Un ADMIN siempre las ve todas.
    private Set<Establecimiento> sedesPara(UsuarioRequestDTO request) {
        return new HashSet<>(request.rol() == Rol.ADMIN
                ? establecimientoService.todas()
                : establecimientoService.buscarTodas(request.sedesPermitidas()));
    }

    // Lanza 409 si el correo ya es de otra cuenta. Al crear, idPropio va en null.
    private void revisarCorreoLibre(String correo, UUID idPropio) {
        usuarioRepository.findByCorreo(correo)
                .filter(otro -> !otro.getId().equals(idPropio))
                .ifPresent(otro -> {
                    throw new ConflictoException("Ya existe una cuenta con ese correo.");
                });
    }
}
