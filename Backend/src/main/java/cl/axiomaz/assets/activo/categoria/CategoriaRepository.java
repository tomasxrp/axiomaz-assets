package cl.axiomaz.assets.activo.categoria;

import org.springframework.data.repository.Repository;

import java.util.List;
import java.util.Optional;

// Consultas a la tabla categoria. Es solo de lectura, no hay pantalla para cambiarlas.
public interface CategoriaRepository extends Repository<Categoria, Short> {

    // Trae todas las categorías en su orden
    List<Categoria> findAllByOrderById();

    // Busca una por su nombre exacto, que es como la manda el frontend
    Optional<Categoria> findByNombre(String nombre);
}
