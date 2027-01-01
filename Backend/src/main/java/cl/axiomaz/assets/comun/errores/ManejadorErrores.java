package cl.axiomaz.assets.comun.errores;

import java.sql.SQLException;
import java.util.stream.Collectors;

import org.jspecify.annotations.Nullable;
import org.springframework.context.support.DefaultMessageSourceResolvable;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Único lugar que convierte excepciones en respuestas: siempre ProblemDetail con "detail" en español.
 * Los errores no previstos quedan para Spring, que los registra en el log y responde 500 sin detalles.
 */
@RestControllerAdvice
class ManejadorErrores extends ResponseEntityExceptionHandler {

    private static final String CLAVE_UNICA_REPETIDA = "23505"; // Código de PostgreSQL

    @ExceptionHandler
    ProblemDetail noEncontrado(NoEncontradoException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler
    ProblemDetail conflicto(ConflictoException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** Dos peticiones simultáneas pueden pasar la revisión del servicio; la base rechaza la segunda. */
    @ExceptionHandler
    ProblemDetail restriccionDeLaBase(DataIntegrityViolationException ex) {
        if (ex.getMostSpecificCause() instanceof SQLException sql && CLAVE_UNICA_REPETIDA.equals(sql.getSQLState())) {
            return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Ese dato ya está registrado.");
        }
        throw ex; // Otra restricción violada es un error nuestro: 500
    }

    /** Errores del propio Spring (validación, JSON, método HTTP): reemplaza sus textos en inglés. */
    @Override
    protected @Nullable ResponseEntity<Object> handleExceptionInternal(Exception ex, @Nullable Object body,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        String detalle = ex instanceof MethodArgumentNotValidException invalido
                ? mensajesDeValidacion(invalido)
                : textoPara(status);
        return super.handleExceptionInternal(ex, ProblemDetail.forStatusAndDetail(status, detalle), headers, status, request);
    }

    private static String mensajesDeValidacion(MethodArgumentNotValidException ex) {
        return ex.getBindingResult().getAllErrors().stream()
                .map(DefaultMessageSourceResolvable::getDefaultMessage)
                .sorted()
                .collect(Collectors.joining(" "));
    }

    private static String textoPara(HttpStatusCode status) {
        return switch (status.value()) {
            case 400 -> "Los datos enviados no tienen el formato esperado.";
            case 404 -> "No encontramos lo que buscas.";
            case 413 -> "El archivo supera el tamaño permitido.";
            default -> status.is4xxClientError()
                    ? "No se pudo procesar la solicitud."
                    : "El servidor tuvo un problema. Inténtalo en unos minutos.";
        };
    }
}
