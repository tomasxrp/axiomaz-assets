CREATE TABLE establecimiento (
    id         uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    cliente_id uuid NOT NULL REFERENCES cliente (id),
    nombre     text NOT NULL,
    -- La usará la clave foránea compuesta de activo, para que su sede sea del mismo cliente.
    CONSTRAINT establecimiento_id_cliente_unico UNIQUE (id, cliente_id)
);
