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

// Aquí las excepciones se convierten en respuestas, siempre con "detail" en español.
// Los errores inesperados los maneja Spring: los deja en el log y responde 500.
@RestControllerAdvice
class ManejadorErrores extends ResponseEntityExceptionHandler {

    private static final String CLAVE_UNICA_REPETIDA = "23505"; // Código de PostgreSQL

    // 400
    @ExceptionHandler
    ProblemDetail datoInvalido(DatoInvalidoException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    // 401
    @ExceptionHandler
    ProblemDetail sinSesion(SinSesionException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    // 403
    @ExceptionHandler
    ProblemDetail sinPermiso(SinPermisoException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    // 404
    @ExceptionHandler
    ProblemDetail noEncontrado(NoEncontradoException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    // 409
    @ExceptionHandler
    ProblemDetail conflicto(ConflictoException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    // Si llegan dos peticiones iguales a la vez, la base rechaza la segunda y se responde 409
    @ExceptionHandler
    ProblemDetail restriccionDeLaBase(DataIntegrityViolationException ex) {
        if (ex.getMostSpecificCause() instanceof SQLException sql && CLAVE_UNICA_REPETIDA.equals(sql.getSQLState())) {
            return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Ese dato ya está registrado.");
        }
        throw ex; // Otra restricción violada es un error nuestro: 500
    }

    // Errores del propio Spring (validación, JSON mal escrito...): cambia sus textos en inglés
    @Override
    protected @Nullable ResponseEntity<Object> handleExceptionInternal(Exception ex, @Nullable Object body,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        String detalle = ex instanceof MethodArgumentNotValidException invalido
                ? mensajesDeValidacion(invalido)
                : textoPara(status);
        return super.handleExceptionInternal(ex, ProblemDetail.forStatusAndDetail(status, detalle), headers, status, request);
    }

    // Junta los mensajes de los campos que fallaron
    private static String mensajesDeValidacion(MethodArgumentNotValidException ex) {
        return ex.getBindingResult().getAllErrors().stream()
                .map(DefaultMessageSourceResolvable::getDefaultMessage)
                .sorted()
                .collect(Collectors.joining(" "));
    }

    // Texto general según el código de error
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
