package cl.axiomaz.assets.usuario;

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

// Reglas de las cuentas
@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final EstablecimientoService establecimientoService;
    private final Acceso acceso;

    public UsuarioService(UsuarioRepository usuarioRepository, EstablecimientoService establecimientoService,
                          Acceso acceso) {
        this.usuarioRepository = usuarioRepository;
        this.establecimientoService = establecimientoService;
        this.acceso = acceso;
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

        usuario.setNombre(request.nombre().strip());
        usuario.setCorreo(correo);
        usuario.setRol(request.rol());
        usuario.setActivo(request.activo());
        usuario.setSedes(sedes);

        return UsuarioResponseDTO.desde(usuarioRepository.save(usuario));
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
