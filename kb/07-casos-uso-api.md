# Casos de Uso de la API - PetClinic

## Crear un Owner
**Endpoint:** POST /petclinic/api/owners
**Body requerido:**
```json
{
  "firstName": "string",
  "lastName": "string",
  "address": "string",
  "city": "string",
  "telephone": "string"
}