# Políticas de Calidad - PetClinic

## Severidad de Bugs

### Crítico
- El sistema no funciona
- Pérdida de datos
- Bloqueo total de usuarios

### Alto
- Funcionalidad principal afectada
- Sin workaround

### Medio
- Funcionalidad secundaria afectada
- Con workaround

### Bajo
- Problemas cosméticos
- No afecta funcionalidad

## SLAs de Resolución
- Crítico: 4 horas
- Alto: 24 horas
- Medio: 3 días
- Bajo: 7 días

## Criterios de Salida para Release
- No hay bugs críticos o altos abiertos
- Cobertura de pruebas mayor al 80%
- Todos los tests de regresión pasan
- Performance dentro de los límites aceptables
