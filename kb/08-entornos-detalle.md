# Detalle de Entornos - PetClinic

## Ambiente DEV
- **URL:** http://localhost:8080
- **Base de datos:** PostgreSQL local (puerto 5432)
- **Datos:** Se reinician con cada deploy de Docker Compose
- **Uso:** Desarrollo local y pruebas unitarias

## Ambiente QA
- **URL:** http://qa.petclinic.local
- **Base de datos:** PostgreSQL compartida
- **Datos:** Se limpian cada noche a las 2:00 AM
- **Uso:** Pruebas de integración y regresión

## Ambiente STAGING
- **URL:** http://staging.petclinic.local
- **Base de datos:** Réplica de producción (datos anonimizados)
- **Datos:** Se actualizan semanalmente
- **Uso:** Pruebas de aceptación y performance

## Ambiente PROD
- **URL:** http://petclinic.example.com
- **Base de datos:** PostgreSQL en cluster
- **Datos:** Reales (acceso restringido)
- **Uso:** Producción (solo lectura para QA)
