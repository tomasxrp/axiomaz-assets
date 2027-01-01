CREATE TABLE log_auditoria (
    id                 uuid        NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    -- Lo pone la base. Ordena los eventos que tienen la misma fecha.
    orden              bigint      NOT NULL GENERATED ALWAYS AS IDENTITY,
    fecha              timestamptz NOT NULL,
    usuario_id         uuid REFERENCES usuario (id),
    usuario_nombre     text        NOT NULL,
    accion             text        NOT NULL,
    entidad            text        NOT NULL,
    -- Sin clave foránea, porque apunta a varias tablas.
    entidad_id         text        NOT NULL,
    establecimiento_id uuid REFERENCES establecimiento (id),
    referencia         text        NOT NULL,
    cambios            jsonb       NOT NULL DEFAULT '[]',
    motivo             text        NOT NULL DEFAULT ''
);

CREATE INDEX log_orden ON log_auditoria (orden DESC);
CREATE INDEX log_entidad ON log_auditoria (entidad_id);

-- La aplicación solo puede leer y agregar. Nadie corrige la historia.
REVOKE UPDATE, DELETE, TRUNCATE ON log_auditoria FROM axioma_app;
