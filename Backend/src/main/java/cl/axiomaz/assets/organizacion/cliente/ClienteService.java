package cl.axiomaz.assets.organizacion.cliente;

import cl.axiomaz.assets.comun.errores.ConflictoException;
import cl.axiomaz.assets.comun.errores.NoEncontradoException;
import cl.axiomaz.assets.organizacion.cliente.dto.ClienteRequestDTO;
import cl.axiomaz.assets.organizacion.cliente.dto.ClienteResponseDTO;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class ClienteService {

    private final ClienteRepository clienteRepository;

    public ClienteService(ClienteRepository clienteRepository) {
        this.clienteRepository = clienteRepository;
    }

    @Transactional(readOnly = true)
    public Cliente buscar(UUID id) {
        return clienteRepository.findById(id).orElseThrow(ClienteService::noEncontrado);
    }


    @Transactional(readOnly = true)
    public List<ClienteResponseDTO> listar() {
        return clienteRepository.findAll()
                .stream()
                .map(ClienteResponseDTO::desde)
                .toList();
    }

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

    /**
     * Reserva el siguiente número de correlativo para un cliente.
     * Usa bloqueo pesimista para que dos hilos concurrentes no obtengan el mismo número.
     * Debe llamarse dentro de una transacción ya abierta (la del alta del activo).
     */
    @Transactional
    public int siguienteCorrelativo(UUID clienteId) {
        Cliente cliente = clienteRepository.findByIdConBloqueo(clienteId)
                .orElseThrow(ClienteService::noEncontrado);

        int siguiente = cliente.getUltimoCorrelativo() + 1;
        cliente.setUltimoCorrelativo(siguiente);
        // save explícito no es necesario porque la entidad está gestionada,
        // pero lo dejamos claro para quien lea el código.
        clienteRepository.save(cliente);

        return siguiente;
    }

    private static NoEncontradoException noEncontrado() {
        return new NoEncontradoException("No encontramos el cliente.");
    }

}
