package cl.axiomaz.assets.seguridad;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

// Seguridad general de la API. Falta agregar el inicio de sesión.
@Configuration
class SeguridadConfig {

	// Todo pide sesión salvo la salud y la documentación. Sin sesión responde 401, no redirige.
	@Bean
	SecurityFilterChain filtros(HttpSecurity http) throws Exception {
		return http
			.authorizeHttpRequests(rutas -> rutas
				// La documentación solo existe con el perfil dev.
				.requestMatchers("/actuator/health", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
				.anyRequest().authenticated())
			.exceptionHandling(errores -> errores.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
			.build();
	}

}
