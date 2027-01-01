package cl.axiomaz.assets;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.test.context.DynamicPropertyRegistrar;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.MountableFile;

/** PostgreSQL real con los mismos dos usuarios de producción, para que las pruebas detecten problemas de permisos. */
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

	@Bean
	PostgreSQLContainer postgres() {
		return new PostgreSQLContainer("postgres:18")
			.withDatabaseName("axioma")
			.withUsername("axioma_owner")
			.withPassword("owner_test")
			.withEnv("DB_APP_PASSWORD", "app_test")
			.withCopyFileToContainer(MountableFile.forHostPath("db/init/01-usuario-app.sh", 0755),
					"/docker-entrypoint-initdb.d/01-usuario-app.sh");
	}

	@Bean
	DynamicPropertyRegistrar conexion(PostgreSQLContainer postgres) {
		return propiedades -> {
			propiedades.add("spring.datasource.url", postgres::getJdbcUrl);
			propiedades.add("spring.datasource.username", () -> "axioma_app");
			propiedades.add("spring.datasource.password", () -> "app_test");
			propiedades.add("spring.flyway.user", postgres::getUsername);
			propiedades.add("spring.flyway.password", postgres::getPassword);
		};
	}

}
