package cl.axiomaz.assets.bitacora;

import cl.axiomaz.assets.bitacora.dto.EventoResponseDTO;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Ruta de la bitácora. Solo se puede leer: no hay crear, editar ni borrar.
@RestController
@RequestMapping("/api/eventos")
public class EventoController {

    private final Bitacora bitacora;

    public EventoController(Bitacora bitacora) {
        this.bitacora = bitacora;
    }

    // Devuelve los eventos que puede ver el usuario
    @GetMapping
    public ResponseEntity<List<EventoResponseDTO>> listar() {
        return ResponseEntity.ok(bitacora.listar());
    }
}
