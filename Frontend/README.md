# AXIOMA Z Assets: frontend

React 19, TypeScript y Vite. Interfaz para escritorio y celular, instalable como PWA.

## Uso

```bash
npm install
npm run dev        # desarrollo
npm run build      # compila en dist/
npm run lint
npm test           # reglas de negocio
npm run test:e2e   # recorridos en Chrome, Firefox, Android e iPhone
```

La primera vez, `npx playwright install` descarga los navegadores de prueba.

## Modos

| `VITE_API_MODE` | Qué hace |
| --- | --- |
| `mock` (por defecto) | Datos ficticios guardados en el navegador. Se elige un perfil para entrar. |
| `http` | Usa el backend en `/api` e inicia sesión con Google. |

Para volver a los datos iniciales de la demostración, borra los datos del sitio en el navegador.

`docker compose up --build` publica la demostración en http://localhost:8080. La cámara funciona en `localhost`; desde un celular se necesita HTTPS.

## Organización

- `src/api`: contratos (Zod), interfaz `ApiCliente` y sus dos implementaciones.
- `src/dominio`: permisos, flujos de los módulos, catálogo, IST, alertas, importación e informes. No dependen de React.
- `src/componentes`: piezas compartidas. `src/vistas`: una carpeta por sección.
- `src/index.css`: colores del tema claro y oscuro. Los de marca los calcula `ProveedorTema`.

Los módulos operativos (asignaciones, movimientos, mantenciones, compras, licencias, tickets, auditorías, bajas y presupuesto) comparten pantalla. Sus campos, estados y pasos están en `src/dominio/modulos.ts`.

## Pendiente con el backend

Las rutas de `src/api/http/ClienteHttp.ts` son una propuesta: aún no existe un servidor contra el cual probarlas. Los permisos de la interfaz solo ocultan opciones; el servidor debe validar cada operación por organización, sede y rol.
