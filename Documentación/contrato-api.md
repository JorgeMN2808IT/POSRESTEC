# Contrato de la API RestTEC

## Convenciones

- Los datos se envían y reciben en JSON.
- Todas las operaciones requieren el encabezado `Authorization: Bearer {token}`, excepto el login y el registro de clientes.
- La contraseña se envía, pero nunca se devuelve. Se almacena encriptada.
- Fechas: `AAAA-MM-DD`. Fecha y hora: ISO 8601 (`2027-01-01T12:30:00-06:00`). Montos en colones.
- Roles: `administrador`, `gerente` (administrador de restaurante), `chef`, `cliente`.
- Errores comunes: 400 datos inválidos, 401 sin sesión, 403 sin permiso, 404 no existe, 409 conflicto.
- Formato de error: `{ "mensaje": "El correo ya existe" }`

## Login

### Iniciar sesión
POST /api/auth/login
Quién: todos
Envía:
```json
{ "correo": "admin@resttec.com", "password": "Ejemplo123" }
```
Responde 200:
```json
{ "token": "abc123", "usuarioId": 1, "nombre": "Ana Mora", "rol": "administrador" }
```
Errores: 400, 401

## Restaurantes

### Listar
GET /api/restaurantes
Quién: administrador, cliente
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
Responde 200: lista de empleados (sin "password")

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
Responde 201: lo mismo, con "id" y sin "password"
Errores: 400, 409 si el correo ya existe

### Actualizar
PUT /api/empleados/{id}
Quién: administrador
Envía: los mismos campos que al crear ("password" es opcional)
Responde 200: el empleado actualizado
Errores: 400, 404, 409

### Eliminar
DELETE /api/empleados/{id}
Quién: administrador
Responde 204
Errores: 404

### Asignar a un restaurante
PUT /api/restaurantes/{id}/empleados/{empleadoId}
Quién: administrador
Responde 204
Errores: 404

### Desasignar de un restaurante
DELETE /api/restaurantes/{id}/empleados/{empleadoId}
Quién: administrador
Responde 204
Errores: 404

---

> Las secciones siguientes son una propuesta pendiente de revisión por el equipo.

## Mesas

- GET /api/restaurantes/{id}/mesas — administrador, cliente. Responde 200: lista de mesas
- POST /api/restaurantes/{id}/mesas — administrador. Responde 201
- PUT /api/restaurantes/{id}/mesas/{mesaId} — administrador. Responde 200
- DELETE /api/restaurantes/{id}/mesas/{mesaId} — administrador. Responde 204

```json
{ "numero": 4, "capacidad": 6 }
```
Errores: 404, 409 si el número ya existe en el restaurante

### Disponibilidad
GET /api/restaurantes/{id}/mesas/disponibles
Quién: cliente
Responde 200:
```json
[{ "mesaId": 4, "numero": 4, "capacidad": 6, "disponibleDesde": "2027-01-01T18:00:00-06:00", "disponibleHasta": "2027-01-01T20:00:00-06:00" }]
```

## Platos

- GET /api/platos — gerente. Responde 200
- POST /api/platos — gerente. Responde 201
- PUT /api/platos/{id} — gerente. Responde 200
- DELETE /api/platos/{id} — gerente. Responde 204. Error 409 si es un plato por defecto

```json
{
  "nombre": "Casado",
  "descripcion": "Arroz, frijoles, ensalada, plátano maduro, picadillo y proteína; con té frío",
  "calorias": 850,
  "tiempoPreparacionMin": 20,
  "categorias": ["almuerzos"],
  "ingredientes": ["arroz", "frijoles", "plátano"]
}
```

### Categorías
GET /api/categorias — gerente, cliente. Responde 200: lista de categorías

## Menú

- GET /api/restaurantes/{id}/menu — gerente, cliente. Responde 200
- POST /api/restaurantes/{id}/menu — gerente. Responde 201
- PUT /api/restaurantes/{id}/menu/{platoId} — gerente. Responde 200
- DELETE /api/restaurantes/{id}/menu/{platoId} — gerente. Responde 204

```json
{ "platoId": 4, "costo": 2000, "precio": 3500 }
```
El "costo" no se muestra al cliente.

## Clientes

- POST /api/clientes — registro, sin sesión. Responde 201. Error 409 si el correo o la cédula existen
- GET /api/clientes/{id} — el propio cliente. Responde 200
- PUT /api/clientes/{id} — el propio cliente. Responde 200
- DELETE /api/clientes/{id} — el propio cliente. Responde 204

```json
{
  "cedula": "1-1111-1111",
  "nombre": "María",
  "apellidos": "Solís Mora",
  "provincia": "San José",
  "canton": "Montes de Oca",
  "distrito": "San Pedro",
  "fechaNacimiento": "2000-08-15",
  "telefonos": ["8888-1111"],
  "correo": "maria@correo.com",
  "password": "Ejemplo123"
}
```

## Pedidos

El carrito se maneja en la app (SQLite) y se envía al confirmar.

### Crear
POST /api/pedidos
Quién: cliente (se identifica con el token)
Envía:
```json
{
  "idLocal": "a1b2c3d4",
  "restauranteId": 1,
  "mesaId": 4,
  "comensales": 3,
  "platos": [{ "platoId": 4, "cantidad": 2 }]
}
```
"idLocal" evita duplicar un pedido al sincronizar. Si ya existe, responde 200 con el pedido guardado.
Responde 201: el pedido con "id", "fechaHora", "estado", "total" y, por plato, "detalleId", "tiempoEstimadoMin" y "horaEstimadaFin"
Errores: 400, 409 si la mesa no está disponible

### Consultar
- GET /api/pedidos/mios — cliente. Pedidos propios activos, con el porcentaje restante de cada plato
- GET /api/pedidos?estado=activo — gerente. Pedidos de todo el sistema, del más antiguo al más reciente; cada uno incluye "restauranteId"
- GET /api/pedidos?estado=activo&restauranteId={id} — gerente. Filtra por restaurante
- GET /api/restaurantes/{id}/pedidos?estado=activo — chef. Agrupados por chef, incluidos los no asignados
- GET /api/pedidos/{id} — gerente, chef o el cliente dueño. Otro cliente recibe 404

### Tomar un pedido
PUT /api/pedidos/{id}/chef
Quién: chef
Responde 200
Errores: 404, 409 si otro chef ya lo tomó

### Completar un plato
PUT /api/pedidos/{id}/platos/{detalleId}/completado
Quién: chef asignado
Responde 204
Errores: 403, 404

### Marcar como entregado
PUT /api/pedidos/{id}/entregado
Quién: gerente, chef (el chef solo en pedidos que tiene asignados)
Responde 204
Errores: 403, 404, 409 si faltan platos por completar

## Facturas

### Generar
POST /api/pedidos/{id}/facturas
Quién: gerente
Envía:
```json
{ "detalles": [{ "detalleId": 10, "cantidad": 1 }] }
```
Responde 201: "id", "consecutivo" (por restaurante), "fechaHora", platos incluidos, "montoFactura" y "totalPedido"
Errores: 400, 404, 409 si la cantidad ya fue facturada

### Listar
GET /api/pedidos/{id}/facturas — gerente. Responde 200

## Feedback (MongoDB)

POST /api/pedidos/{id}/feedback
Quién: cliente dueño del pedido
Envía:
```json
{ "estrellas": 5, "comentario": "Muy rico" }
```
La API registra el usuario y la fecha y hora.
Responde 201
Errores: 400 si las estrellas no están entre 1 y 5, 404, 409 si el pedido no se ha entregado

## Reportes

Quién: gerente. Sin filtro abarcan todo el sistema; con `?restauranteId={id}` se limitan a un restaurante. Responden 200 con hasta 10 registros. El PDF se genera en la aplicación web.

- GET /api/reportes/platos-mas-vendidos
- GET /api/reportes/platos-mas-ganancias
- GET /api/reportes/platos-mejor-feedback
- GET /api/reportes/clientes-mas-ordenes

```json
[{ "posicion": 1, "nombre": "Casado", "valor": 120 }]
```

## Ubicaciones

Sin sesión, para las listas desplegables.

- GET /api/provincias
- GET /api/provincias/{id}/cantones
- GET /api/cantones/{id}/distritos

## Pendiente de definir

- Duración de la reserva de una mesa.
- Cómo se calcula el tiempo estimado (ingredientes y carga del chef), si el chef se asigna después de generar el pedido.