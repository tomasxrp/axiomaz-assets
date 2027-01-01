CREATE TABLE cliente (
    id          uuid        NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    nombre      text        NOT NULL,
    codigo      text        NOT NULL,
    activo      boolean     NOT NULL DEFAULT true,
    ultimo_correlativo integer NOT NULL DEFAULT 0,
    CONSTRAINT cliente_codigo_unico UNIQUE (codigo),
    CONSTRAINT cliente_codigo_formato CHECK (codigo ~ '^[A-Z]{2,4}$')
);
