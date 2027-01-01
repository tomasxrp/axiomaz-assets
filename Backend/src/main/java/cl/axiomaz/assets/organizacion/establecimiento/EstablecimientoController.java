package cl.axiomaz.assets.organizacion.establecimiento;

import cl.axiomaz.assets.organizacion.establecimiento.dto.EstablecimientoRequestDTO;
import cl.axiomaz.assets.organizacion.establecimiento.dto.EstablecimientoResponseDTO;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Rutas de sedes
@RestController
@RequestMapping("/api/establecimientos")
public class EstablecimientoController {

    private final EstablecimientoService establecimientoService;

    public EstablecimientoController(EstablecimientoService establecimientoService) {
        this.establecimientoService = establecimientoService;
    }

    // Devuelve la lista de sedes
    @GetMapping
    public ResponseEntity<List<EstablecimientoResponseDTO>> listar() {
        return ResponseEntity.ok(establecimientoService.listar());
    }

    // Crea una sede y responde 201
    @PostMapping
    public ResponseEntity<EstablecimientoResponseDTO> crear(@Valid @RequestBody EstablecimientoRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(establecimientoService.crear(request));
    }
}
