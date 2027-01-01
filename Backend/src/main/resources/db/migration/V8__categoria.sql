CREATE TABLE categoria (
    id                smallint NOT NULL PRIMARY KEY,
    nombre            text     NOT NULL,
    tipo              text     NOT NULL,
    vida_util_anios   integer,
    esquema_atributos jsonb    NOT NULL,
    CONSTRAINT categoria_nombre_unico UNIQUE (nombre),
    CONSTRAINT categoria_tipo_valido CHECK (tipo IN ('físico', 'licencia', 'servicio'))
);

-- Mismos nombres y claves que dominio/catalogo.ts del frontend.
INSERT INTO categoria (id, nombre, tipo, vida_util_anios, esquema_atributos) VALUES
    (1, 'Computación',             'físico',   5,    '["cpu", "ram", "disco", "so", "ip", "mac", "soporte", "antivirus", "parches"]'),
    (2, 'Impresión y audiovisual', 'físico',   6,    '["ip", "mac"]'),
    (3, 'Redes',                   'físico',   7,    '["ip", "mac", "puertos", "firmware", "conectadoA"]'),
    (4, 'Servidores y energía',    'físico',   6,    '["cpu", "ram", "disco", "so", "ip", "mac", "soporte", "antivirus", "parches"]'),
    (5, 'Seguridad y telefonía',   'físico',   7,    '["ip", "mac"]'),
    (6, 'Periféricos y repuestos', 'físico',   5,    '[]'),
    (7, 'Software',                'licencia', NULL, '["version", "puestos"]'),
    (8, 'Servicios',               'servicio', NULL, '["contrato"]');
