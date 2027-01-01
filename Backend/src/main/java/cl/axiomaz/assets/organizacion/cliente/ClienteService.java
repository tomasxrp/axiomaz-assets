package cl.axiomaz.assets.organizacion.cliente;

import java.util.List;

import org.springframework.stereotype.Service;

import cl.axiomaz.assets.organizacion.cliente.dto.ClienteRequestDTO;

@Service
public class ClienteService {

    private final ClienteRepository clienteRepository;

    public ClienteService(ClienteRepository clienteRepository) {
        this.clienteRepository = clienteRepository;
    }

    private List<Cliente> listar() {
        return clienteRepository.findAll();
    }

    private Cliente crear(ClienteRequestDTO clienteRequestDTO) {
        boolean clienteExiste = clienteRepository.existsByCodigo(clienteRequestDTO.getCodigo());

        if (clienteEncontrado == true) {
            throw new IllegalArgumentException("Ya existe un cliente con el código proporcionado");
        }

        return clienteRepository.save(Cliente.builder()
                .nombre(clienteRequestDTO.getNombre())
                .codigo(clienteRequestDTO.getCodigo())
                .ultimoCorrelativo(0)
                .build());  

    }
    
}
