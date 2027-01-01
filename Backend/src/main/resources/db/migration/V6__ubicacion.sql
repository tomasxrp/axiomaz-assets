CREATE TABLE ubicacion (
    id                 uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    establecimiento_id uuid NOT NULL REFERENCES establecimiento (id),
    padre_id           uuid,
    tipo               text NOT NULL,
    nombre             text NOT NULL,
    nombre_norm        text NOT NULL,
    CONSTRAINT ubicacion_tipo_valido CHECK (tipo IN ('edificio', 'piso', 'sala')),
    CONSTRAINT ubicacion_id_sede_unico UNIQUE (id, establecimiento_id),
    -- El padre tiene que ser de la misma sede.
    CONSTRAINT ubicacion_padre_misma_sede
        FOREIGN KEY (padre_id, establecimiento_id) REFERENCES ubicacion (id, establecimiento_id),
    -- Sin nombres repetidos en el mismo nivel, tampoco en el primero (padre_id nulo).
    CONSTRAINT ubicacion_nombre_unico UNIQUE NULLS NOT DISTINCT (establecimiento_id, padre_id, nombre_norm)
);
