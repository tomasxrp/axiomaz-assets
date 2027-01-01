-- axioma_owner ejecuta las migraciones; axioma_app solo lee y escribe datos.
-- Estos permisos se aplican solos a cada tabla que cree una migración posterior.
-- log_auditoria será la excepción: su migración debe quitar UPDATE y DELETE a axioma_app.
GRANT USAGE ON SCHEMA public TO axioma_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO axioma_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO axioma_app;
