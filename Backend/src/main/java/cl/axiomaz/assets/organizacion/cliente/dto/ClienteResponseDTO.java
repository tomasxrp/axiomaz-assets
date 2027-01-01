package cl.axiomaz.assets.organizacion.cliente.dto;

import cl.axiomaz.assets.organizacion.cliente.Cliente;

import java.util.UUID;

public record ClienteResponseDTO(UUID id, String nombre, String codigo, boolean activo) { 

    public static ClienteResponseDTO desde(Cliente cliente) {
        return new ClienteResponseDTO(
                cliente.getId(),
                cliente.getNombre(),
                cliente.getCodigo(),
                cliente.isActivo()
        );
    }
    
}
