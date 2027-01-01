#!/bin/bash
# Crea el usuario con que se conecta la aplicación. Solo corre cuando el volumen está vacío.
set -e
psql -v ON_ERROR_STOP=1 -v clave="$DB_APP_PASSWORD" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
CREATE ROLE axioma_app LOGIN PASSWORD :'clave';
SQL
