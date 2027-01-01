package cl.axiomaz.assets.usuario;

import cl.axiomaz.assets.organizacion.establecimiento.Establecimiento;
import cl.axiomaz.assets.seguridad.Rol;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Maneja qué sedes ve cada usuario. Va aparte de UsuarioService porque las sedes
// lo necesitan, y UsuarioService ya depende de las sedes (quedarían en círculo).
@Service
public class AlcanceService {

    private final UsuarioRepository usuarioRepository;

    public AlcanceService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    // Le da acceso a una sede nueva a todos los administradores
    @Transactional
    public void darAccesoALosAdmin(Establecimiento sede) {
        usuarioRepository.findByRol(Rol.ADMIN).forEach(admin -> admin.getSedes().add(sede));
    }
}
