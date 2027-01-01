package cl.axiomaz.assets.organizacion.establecimiento;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import cl.axiomaz.assets.organizacion.cliente.ClienteService;
import cl.axiomaz.assets.organizacion.establecimiento.dto.EstablecimientoRequestDTO;
import cl.axiomaz.assets.organizacion.establecimiento.dto.EstablecimientoResponseDTO;

// Reglas de las sedes
@Service
public class EstablecimientoService {

    private final EstablecimientoRepository establecimientoRepository;
    private final ClienteService clienteService;

    public EstablecimientoService(EstablecimientoRepository establecimientoRepository, ClienteService clienteService) {
        this.establecimientoRepository = establecimientoRepository;
        this.clienteService = clienteService;
    }

    // Trae todas las sedes.
    // Pendiente: filtrar por las sedes permitidas del usuario, cuando exista usuario_alcance.
    @Transactional(readOnly = true)
    public List<EstablecimientoResponseDTO> listar() {
        return establecimientoRepository.findAll()
                .stream()
                .map(EstablecimientoResponseDTO::desde)
                .toList();
    }

    // Crea una sede para un cliente que ya existe.
    // Pendiente: exigir "administrar", dar acceso a los ADMIN y anotar en la bitácora.
    @Transactional
    public EstablecimientoResponseDTO crear(EstablecimientoRequestDTO request) {
        Establecimiento establecimiento = establecimientoRepository.save(
                Establecimiento.builder()
                        .nombre(request.nombre().strip())
                        .cliente(clienteService.buscar(request.clienteId()))
                        .build()
        );

        return EstablecimientoResponseDTO.desde(establecimiento);
    }
}
