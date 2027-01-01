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


@Entity
@Table(name = "clientes")
@Builder
@Setter @Getter
public class Cliente {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    String nombre;

    @Column(unique = true, length = 4, nullable = false)
    private String codigo;

    @Column(name = "ultimo_correlativo", nullable = false)
    private int ultimoCorrelativo;
}
