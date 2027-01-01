package cl.axiomaz.assets.seguridad;

import static cl.axiomaz.assets.seguridad.Permiso.*;

import java.util.Set;

// Los perfiles del sistema y lo que puede hacer cada uno
public enum Rol {

    // Administra todo, pero no autoriza bajas: eso es solo del cliente
    ADMIN(ACTIVOS_CREAR, ACTIVOS_EDITAR, OPERAR, TICKETS, CONTAR, CERRAR, BAJAS_PROPONER, BAJAS_EVALUAR,
            PRESUPUESTO, IMPORTAR, EXPORTAR, BITACORA, ADMINISTRAR),
    SUPERVISOR(ACTIVOS_CREAR, ACTIVOS_EDITAR, OPERAR, TICKETS, CONTAR, CERRAR, BAJAS_PROPONER,
            PRESUPUESTO, IMPORTAR, EXPORTAR, BITACORA),
    TECNICO(ACTIVOS_CREAR, ACTIVOS_EDITAR, OPERAR, TICKETS, CONTAR, BAJAS_PROPONER, IMPORTAR, EXPORTAR),
    PRACTICANTE(ACTIVOS_CREAR, TICKETS, CONTAR),
    DIRECTOR(EXPORTAR),
    REPRESENTANTE(PATRIMONIO_APROBAR, EXPORTAR, BITACORA);

    private final Set<Permiso> permisos;

    Rol(Permiso... permisos) {
        this.permisos = Set.of(permisos);
    }

    // Dice si este rol tiene el permiso
    public boolean puede(Permiso permiso) {
        return permisos.contains(permiso);
    }
}
