package cl.axiomaz.assets.organizacion.cliente;

import cl.axiomaz.assets.bitacora.Bitacora;
import cl.axiomaz.assets.bitacora.Evento;
import cl.axiomaz.assets.comun.errores.ConflictoException;
import cl.axiomaz.assets.comun.errores.NoEncontradoException;
import cl.axiomaz.assets.organizacion.cliente.dto.ClienteRequestDTO;
import cl.axiomaz.assets.organizacion.cliente.dto.ClienteResponseDTO;
import cl.axiomaz.assets.seguridad.Acceso;
import cl.axiomaz.assets.seguridad.Permiso;
import cl.axiomaz.assets.seguridad.Rol;
import cl.axiomaz.assets.seguridad.UsuarioActual;
import cl.axiomaz.assets.usuario.Usuario;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

// Reglas de los clientes
@Service
public class ClienteService {

    private final ClienteRepository clienteRepository;
    private final UsuarioActual usuarioActual;
    private final Acceso acceso;
    private final Bitacora bitacora;

    public ClienteService(ClienteRepository clienteRepository, UsuarioActual usuarioActual, Acceso acceso,
                          Bitacora bitacora) {
        this.clienteRepository = clienteRepository;
        this.usuarioActual = usuarioActual;
        this.acceso = acceso;
        this.bitacora = bitacora;
    }

    // Busca un cliente por id, o lanza 404 si no existe
    @Transactional(readOnly = true)
    public Cliente buscar(UUID id) {
        return clienteRepository.findById(id).orElseThrow(ClienteService::noEncontrado);
    }

    // Un ADMIN ve todos los clientes; el resto, solo los de sus sedes
    @Transactional(readOnly = true)
    public List<ClienteResponseDTO> listar() {
        Usuario usuario = usuarioActual.obtener();
        List<Cliente> clientes;

        if (usuario.getRol() == Rol.ADMIN) {
            clientes = clienteRepository.findAll();
        } else {
            Set<UUID> permitidos = usuario.getSedes().stream()
                    .map(sede -> sede.getCliente().getId())
                    .collect(Collectors.toSet());
            clientes = clienteRepository.findAllById(permitidos);
        }

        return clientes.stream()
                .map(ClienteResponseDTO::desde)
                .toList();
    }

    // Crea un cliente, siempre que el código no esté usado
    @Transactional
    public ClienteResponseDTO crear(ClienteRequestDTO request) {
        acceso.exigir(Permiso.ADMINISTRAR);
        String codigo = request.getCodigo().toUpperCase().strip();

        if (clienteRepository.existsByCodigo(codigo)) {
            throw new ConflictoException("El código " + codigo + " ya pertenece a otro cliente.");
        }

        Cliente cliente = clienteRepository.save(
                Cliente.builder()
                        .nombre(request.getNombre().strip())
                        .codigo(codigo)
                        // activo y ultimoCorrelativo toman sus @Builder.Default (true y 0)
                        .build()
        );

        bitacora.anotar(Evento.builder()
                .accion("Creó un cliente")
                .entidad("cliente")
                .entidadId(cliente.getId().toString())
                .referencia(cliente.getNombre())
                .build());

        return ClienteResponseDTO.desde(cliente);
    }

    // Entrega el siguiente número para el código de un activo.
    // Se llama desde el alta del activo, dentro de su misma transacción.
    @Transactional
    public int siguienteCorrelativo(UUID clienteId) {
        Cliente cliente = clienteRepository.findByIdConBloqueo(clienteId)
                .orElseThrow(ClienteService::noEncontrado);

        int siguiente = cliente.getUltimoCorrelativo() + 1;
        cliente.setUltimoCorrelativo(siguiente);
        // JPA lo guarda solo, pero con el save se entiende mejor
        clienteRepository.save(cliente);

        return siguiente;
    }

    // El mismo error 404 para todas las búsquedas de cliente
    private static NoEncontradoException noEncontrado() {
        return new NoEncontradoException("No encontramos el cliente.");
    }
}
