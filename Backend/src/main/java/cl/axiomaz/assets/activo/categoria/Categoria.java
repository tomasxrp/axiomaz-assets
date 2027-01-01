package cl.axiomaz.assets.activo.categoria;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.List;

// Un tipo de activo: Computación, Redes, Software... Son fijas, las carga la migración V8.
@Entity
@Immutable
@Table(name = "categoria")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Categoria {

    @Id
    private Short id;

    @Column(nullable = false, unique = true)
    private String nombre;

    // físico, licencia o servicio
    @Column(nullable = false)
    private String tipo;

    // En null para Software y Servicios
    @Column(name = "vida_util_anios")
    private Integer vidaUtilAnios;

    // Los datos técnicos que se le pueden llenar a un activo de esta categoría
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "esquema_atributos", nullable = false)
    private List<String> esquemaAtributos;
}
