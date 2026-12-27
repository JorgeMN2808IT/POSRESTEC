# Contrato de la API RestTEC

## Login

### Iniciar sesión
POST /api/auth/login
Quién: todos los usuarios
Envía:
```json
{
  "correo": "admin@resttec.com",
  "password": "Ejemplo123"
}
```
Responde 200:
```json
{
  "token": "abc123",
  "usuarioId": 1,
  "nombre": "Ana Mora",
  "rol": "administrador"
}
```
Errores: 400 si falta un dato, 401 si el correo o la contraseña no coinciden


## Restaurantes

### Listar
GET /api/restaurantes
Quién: administrador
Envía: nada
Responde 200: lista de restaurantes

### Crear
POST /api/restaurantes
Quién: administrador
Envía:
```json
{
  "nombre": "RestTEC Cartago",
  "provincia": "Cartago",
  "canton": "Cartago",
  "distrito": "Oriental",
  "capacidad": 60,
  "gerenteId": 3,
  "telefonos": ["2550-0000"]
}
```
Responde 201: lo mismo, más "id"
Errores: 400 si falta el nombre o la capacidad no es mayor que 0

### Actualizar
PUT /api/restaurantes/{id}
Quién: administrador
Envía: los mismos campos que al crear
Responde 200: el restaurante actualizado
Errores: 400, 404

### Eliminar
DELETE /api/restaurantes/{id}
Quién: administrador
Responde 204
Errores: 404


## Empleados

### Listar
GET /api/empleados
Quién: administrador
Envía: nada
Responde 200: lista de empleados

### Crear
POST /api/empleados
Quién: administrador
Envía:
```json
{
  "nombreCompleto": "Carlos Rojas Vega",
  "fechaNacimiento": "1995-04-12",
  "provincia": "Cartago",
  "canton": "Cartago",
  "distrito": "Oriental",
  "salario": 450000,
  "correo": "carlos@resttec.com",
  "password": "Ejemplo123",
  "telefonos": ["8888-0000"],
  "rol": "chef"
}
```
Responde 201: los mismos datos con "id" y sin "password"
Errores: 400 si faltan datos o el rol no es válido, 409 si el correo ya existe

### Actualizar
PUT /api/empleados/{id}
Quién: administrador
Envía: los mismos campos que al crear
Responde 200: el empleado actualizado
Errores: 400, 404

### Eliminar
DELETE /api/empleados/{id}
Quién: administrador
Responde 204
Errores: 404

### Asignar a un restaurante
PUT /api/restaurantes/{id}/empleados/{empleadoId}
Quién: administrador
Envía: nada
Responde 204
Errores: 404 si no existe el restaurante o el empleado

### Desasignar de un restaurante
DELETE /api/restaurantes/{id}/empleados/{empleadoId}
Quién: administrador
Responde 204
Errores: 404 si el empleado no está asignado a ese restaurante