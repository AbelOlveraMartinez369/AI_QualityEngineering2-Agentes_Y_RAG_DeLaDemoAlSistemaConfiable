# FAQ Interno de QA - PetClinic

## ¿Cómo reporto un bug?
Usa el sistema de tickets de Jira. Asigna el ticket al equipo de desarrollo y etiqueta con "PetClinic".

## ¿Qué hago si un test falla en CI?
1. Revisa el log de ejecución en GitHub Actions.
2. Reproduce el fallo localmente con `npm run test:ui`.
3. Si el fallo es real, crea un bug ticket.
4. Si es un test flaky, márcalo con `@flaky` y notifícalo al equipo.

## ¿Cuánto tiempo tengo para resolver un bug crítico?
Según las políticas de calidad, un bug crítico debe resolverse en 4 horas.

## ¿Puedo usar datos de producción para pruebas?
No. Usa siempre datos sintéticos generados con los builders del framework.

## ¿Qué navegador debo usar para pruebas UI?
Chromium es el navegador por defecto. Firefox y WebKit están disponibles pero no son obligatorios.
