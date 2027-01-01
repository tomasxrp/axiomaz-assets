package cl.axiomaz.assets.seguridad;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

/** Base mínima: todo cerrado, y sin sesión se responde 401 en vez de redirigir. El acceso se agrega en el paso 2. */
@Configuration
class SeguridadConfig {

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
