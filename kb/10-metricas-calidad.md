# Métricas de Calidad - PetClinic

## Métricas de Tests

### Tasa de Pasos (Pass Rate)
Porcentaje de tests que pasan en una ejecución. Objetivo: >95%.

### Tiempo de Ejecución
Duración total de la suite. Objetivo: <15 minutos para UI, <5 minutos para API.

### Flaky Rate
Porcentaje de tests que fallan intermitentemente. Objetivo: <2%.

### Coverage
Porcentaje de código ejecutado durante las pruebas. Objetivo: >80%.

## Métricas de Bugs

### Densidad de Bugs
Bugs encontrados por cada 1000 líneas de código. Objetivo: <5.

### Tiempo Medio de Resolución (MTTR)
Tiempo promedio desde que se reporta un bug hasta que se resuelve.
- Crítico: <4 horas
- Alto: <24 horas
- Medio: <3 días
- Bajo: <7 días

### Escape Rate
Bugs que llegan a producción vs. bugs encontrados en pruebas. Objetivo: <10%.
