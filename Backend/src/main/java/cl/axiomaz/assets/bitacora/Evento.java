package cl.axiomaz.assets.bitacora;

import cl.axiomaz.assets.bitacora.dto.CambioDTO;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

// Algo que pasó en el sistema. No tiene setters porque un evento no se cambia nunca.
@Entity
@Immutable
@Table(name = "log_auditoria")
@Builder(toBuilder = true)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Evento {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    // Lo pone la base, sirve para ordenar
    @Column(insertable = false, updatable = false)
    private Long orden;

    @Column(nullable = false)
    private Instant fecha;

    // Quién lo hizo. El nombre se copia para que quede el que tenía en ese momento.
    @Column(name = "usuario_id")
    private UUID usuarioId;

    @Column(name = "usuario_nombre", nullable = false)
    private String usuarioNombre;

    // Qué hizo, por ejemplo "Creó una sede"
    @Column(nullable = false)
    private String accion;

    // Sobre qué lo hizo: cliente, sede, usuario, activo...
    @Column(nullable = false)
    private String entidad;

    @Column(name = "entidad_id", nullable = false)
    private String entidadId;

    // En null si no es de ninguna sede; esos solo los ve el ADMIN
    @Column(name = "establecimiento_id")
    private UUID establecimientoId;

    // Nombre o código para reconocerlo en pantalla
    @Column(nullable = false)
    private String referencia;

    // Se guarda como JSON
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    @Builder.Default
    private List<CambioDTO> cambios = List.of();

    @Column(nullable = false)
    @Builder.Default
    private String motivo = "";
}
