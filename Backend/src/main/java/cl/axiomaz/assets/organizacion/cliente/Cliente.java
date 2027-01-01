package cl.axiomaz.assets.organizacion.cliente;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.UUID;

// Un cliente de Axioma Z, por ejemplo una red de colegios.
@Entity
@Table(name = "cliente")
@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Cliente {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String nombre;

    // Las letras que van en el código de sus activos: AZ-{codigo}-000001
    @Column(unique = true, nullable = false, length = 4)
    private String codigo;

    @Column(nullable = false)
    @Builder.Default
    private boolean activo = true;

    // Último número usado en los códigos de activo
    @Column(name = "ultimo_correlativo", nullable = false)
    @Builder.Default
    private int ultimoCorrelativo = 0;
}
