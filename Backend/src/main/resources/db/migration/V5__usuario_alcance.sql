-- Qué sedes puede ver cada usuario.
CREATE TABLE usuario_alcance (
    usuario_id         uuid NOT NULL REFERENCES usuario (id),
    establecimiento_id uuid NOT NULL REFERENCES establecimiento (id),
    PRIMARY KEY (usuario_id, establecimiento_id)
);
