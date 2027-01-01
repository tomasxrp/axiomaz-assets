package cl.axiomaz.assets.organizacion.ubicacion;

import cl.axiomaz.assets.comun.Textos;
import cl.axiomaz.assets.organizacion.establecimiento.Establecimiento;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

// Un lugar dentro de una sede: edificio, piso o sala. Se arma como árbol con el padre.
@Entity
@Table(name = "ubicacion")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Ubicacion {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "establecimiento_id", nullable = false)
    private Establecimiento establecimiento;

    // Dónde está metida. En null si es del primer nivel.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "padre_id")
    private Ubicacion padre;

    // edificio, piso o sala
    @Column(nullable = false)
    private String tipo;

    @Column(nullable = false)
    private String nombre;

    // El nombre sin tildes ni mayúsculas, para pillar repetidos
    @Column(name = "nombre_norm", nullable = false)
    private String nombreNorm;

    public Ubicacion(Establecimiento establecimiento, Ubicacion padre, String tipo, String nombre) {
        this.establecimiento = establecimiento;
        this.padre = padre;
        this.tipo = tipo;
        renombrar(nombre);
    }

    // Cambia el nombre y su versión normalizada, para que nunca queden distintos
    public void renombrar(String nombre) {
        this.nombre = nombre.strip();
        this.nombreNorm = Textos.normalizar(nombre);
    }

    // Id del padre, o null si es del primer nivel
    public UUID getPadreId() {
        return padre == null ? null : padre.getId();
    }
}
