package cl.axiomaz.assets.organizacion.cliente.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@AllArgsConstructor
@NoArgsConstructor
@Getter @Setter
public class ClienteRequestDTO {
    String nombre;
    String codigo; 
}
