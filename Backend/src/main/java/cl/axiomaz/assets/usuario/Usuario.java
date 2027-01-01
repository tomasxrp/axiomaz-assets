package cl.axiomaz.assets.usuario;

import cl.axiomaz.assets.organizacion.establecimiento.Establecimiento;
import cl.axiomaz.assets.seguridad.Rol;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

// Una cuenta para entrar al sistema
@Entity
@Table(name = "usuario")
@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String nombre;

    // Siempre se guarda en minúsculas
    @Column(nullable = false)
    private String correo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Rol rol;

    // En false la persona no puede entrar
    @Column(nullable = false)
    @Builder.Default
    private boolean activo = true;

    // Clave encriptada, solo para la cuenta de emergencia. Nunca debe salir en un DTO.
    @Column(name = "clave_hash")
    private String claveHash;

    // Sedes que puede ver (tabla usuario_alcance)
    @ManyToMany
    @JoinTable(
            name = "usuario_alcance",
            joinColumns = @JoinColumn(name = "usuario_id"),
            inverseJoinColumns = @JoinColumn(name = "establecimiento_id")
    )
    @Builder.Default
    private Set<Establecimiento> sedes = new HashSet<>();

    // Dice si puede ver esa sede
    public boolean tieneSede(UUID sedeId) {
        return sedes.stream().anyMatch(sede -> sede.getId().equals(sedeId));
    }

    // Deja el correo sin espacios y en minúsculas, para comparar siempre igual
    public static String limpiarCorreo(String correo) {
        return correo.strip().toLowerCase(Locale.ROOT);
    }
}
