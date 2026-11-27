# Niveles de Automatización - PetClinic

## Pirámide de Automatización

### Base: Tests Unitarios
- **Responsable:** Equipo de desarrollo
- **Framework:** JUnit (Java) o Jest (TypeScript)
- **Cobertura objetivo:** 80% de líneas
- **Ejecución:** En cada commit, dentro del IDE

### Medio: Tests de API
- **Responsable:** QA Automation
- **Framework:** Playwright APIRequestContext
- **Cobertura:** CRUD completo de todos los recursos
- **Ejecución:** En CI/CD, antes de los tests de UI

### Tope: Tests de UI
- **Responsable:** QA Automation
- **Framework:** Playwright con Page Object Model
- **Cobertura:** Flujos críticos de usuario (máximo 20% del total)
- **Ejecución:** En CI/CD, después de los tests de API

## Regla de Oro
Si un test puede vivir en API, no lo pongas en UI. Los tests de API son 10x más rápidos y 5x más estables.
