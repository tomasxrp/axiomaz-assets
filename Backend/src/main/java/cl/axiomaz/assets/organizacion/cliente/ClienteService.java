package cl.axiomaz.assets.organizacion.cliente;

import cl.axiomaz.assets.comun.errores.ConflictoException;
import cl.axiomaz.assets.comun.errores.NoEncontradoException;
import cl.axiomaz.assets.organizacion.cliente.dto.ClienteRequestDTO;
import cl.axiomaz.assets.organizacion.cliente.dto.ClienteResponseDTO;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

// Reglas de los clientes
@Service
public class ClienteService {

    private final ClienteRepository clienteRepository;

    public ClienteService(ClienteRepository clienteRepository) {
        this.clienteRepository = clienteRepository;
    }

    // Busca un cliente por id, o lanza 404 si no existe
    @Transactional(readOnly = true)
    public Cliente buscar(UUID id) {
        return clienteRepository.findById(id).orElseThrow(ClienteService::noEncontrado);
    }

    // Trae todos los clientes
    @Transactional(readOnly = true)
    public List<ClienteResponseDTO> listar() {
        return clienteRepository.findAll()
                .stream()
                .map(ClienteResponseDTO::desde)
                .toList();
    }

    // Crea un cliente, siempre que el código no esté usado
    @Transactional
    public ClienteResponseDTO crear(ClienteRequestDTO request) {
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
