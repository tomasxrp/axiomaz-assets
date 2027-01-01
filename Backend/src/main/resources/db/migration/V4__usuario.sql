CREATE TABLE usuario (
    id         uuid    NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    nombre     text    NOT NULL,
    correo     text    NOT NULL,
    rol        text    NOT NULL,
    activo     boolean NOT NULL DEFAULT true,
    -- Solo la usa la cuenta de emergencia; el resto entra con Google.
    clave_hash text,
    CONSTRAINT usuario_rol_valido
        CHECK (rol IN ('ADMIN', 'SUPERVISOR', 'TECNICO', 'PRACTICANTE', 'DIRECTOR', 'REPRESENTANTE'))
);

-- Ana@colegio.cl y ana@colegio.cl son la misma cuenta.
CREATE UNIQUE INDEX usuario_correo ON usuario (lower(correo));
