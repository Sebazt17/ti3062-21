# TI3062-21 — Sistema de Gestión de Seguridad en Infraestructura Cloud y Redes

- **Autor:** Sebastián Ignacio Zárate Tapia (Número de lista: `21`)
- **Asignatura:** T13062 – Gestión de Seguridad de la Información (INACAP Sede La Serena)
- **Docente:** Daniel Ruz Moreno
- **URL Sistema Publicado (Cloudflare Pages):** https://ti3062-21.pages.dev
- **URL Repositorio GitHub:** https://github.com/Sebazt17/ti3062-21

## Descripción del Proyecto
Aplicación web de gestión, planificación, trazabilidad NIST SP 800-53 Rev. 5 y generación automatizada del documento técnico en PDF para la Evaluación 4. Documenta integralmente la arquitectura segura desplegada en AWS Academy (`VPC-21`, `web-21` en subred pública `10.21.1.0/24` y `bd-21` en subred privada aislada `10.21.2.0/24`) para el caso **Centro Médico ValleSalud**.

## Estructura del Repositorio
- `index.html`: Interfaz de los 8 módulos obligatorios.
- `css/styles.css`: Hoja de estilos responsiva.
- `js/store.js`: Persistencia en `localStorage`, autocarga, importación/exportación JSON y compresión de capturas.
- `js/pdf-generator.js`: Generación dinámica en vivo del documento técnico PDF (secciones 0 a 7).
- `js/app.js`: Lógica interactiva, cálculo automático de KPIs y edición en vivo para defensa.
- `data/proyecto-21.json`: Respaldo completo y restaurable de los datos del proyecto.
- `evidencias/`: 28 capturas técnicas sanitizadas (`01` a `28`), sin llaves privadas ni secretos MFA.

## Instrucciones de Uso y Restauración
1. Abrir https://ti3062-21.pages.dev en el navegador.
2. El sistema carga automáticamente `/data/proyecto-21.json` y persiste cualquier edición en el navegador.
3. Para restaurar el proyecto desde archivo, pulsar **Importar JSON** y seleccionar `data/proyecto-21.json` (o usar **Restaurar Base** para sincronizar desde el repositorio).
4. Para editar en vivo durante la defensa, modificar cualquier campo y pulsar **Generar PDF Técnico** para emitir el documento actualizado al instante.