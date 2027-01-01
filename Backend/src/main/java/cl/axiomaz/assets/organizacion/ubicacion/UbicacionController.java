package cl.axiomaz.assets.organizacion.ubicacion;

import cl.axiomaz.assets.organizacion.ubicacion.dto.NombreRequestDTO;
import cl.axiomaz.assets.organizacion.ubicacion.dto.UbicacionRequestDTO;
import cl.axiomaz.assets.organizacion.ubicacion.dto.UbicacionResponseDTO;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

// Rutas de ubicaciones
@RestController
@RequestMapping("/api/ubicaciones")
public class UbicacionController {

    private final UbicacionService ubicacionService;

    public UbicacionController(UbicacionService ubicacionService) {
        this.ubicacionService = ubicacionService;
    }

    // Devuelve las ubicaciones en una lista plana; el árbol lo arma el frontend
    @GetMapping
    public ResponseEntity<List<UbicacionResponseDTO>> listar() {
        return ResponseEntity.ok(ubicacionService.listar());
    }

    // Crea una ubicación y responde 201
    @PostMapping
    public ResponseEntity<UbicacionResponseDTO> crear(@Valid @RequestBody UbicacionRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ubicacionService.crear(request));
    }

    // Cambia solo el nombre
    @PatchMapping("/{id}")
    public ResponseEntity<UbicacionResponseDTO> renombrar(@PathVariable UUID id,
                                                          @Valid @RequestBody NombreRequestDTO request) {
        return ResponseEntity.ok(ubicacionService.renombrar(id, request));
    }
}
