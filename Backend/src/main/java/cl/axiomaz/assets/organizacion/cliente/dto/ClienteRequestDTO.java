package cl.axiomaz.assets.organizacion.cliente.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Lo que llega al crear un cliente
@AllArgsConstructor
@NoArgsConstructor
@Getter @Setter
public class ClienteRequestDTO {
    @NotBlank(message = "El cliente necesita un nombre.")
    String nombre;

    // Acepta minúsculas y espacios en los extremos: el servicio los limpia.
    @NotNull(message = "El código es obligatorio.")
    @Pattern(regexp = "\\s*[A-Za-z]{2,4}\\s*", message = "El código debe tener entre 2 y 4 letras, sin tildes ni ñ.")
    String codigo;
}
