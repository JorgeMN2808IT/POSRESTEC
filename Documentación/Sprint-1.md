# RestTEC · Análisis de interfaz para CE3101

El [enunciado](POSTECREST_Proyecto2026.pdf) comprende siete páginas. Este trabajo cubre la parte visual e interactiva del Sprint 1, con información de prueba. El modelo conceptual y relacional es otro entregable del mismo sprint y queda pendiente en el proyecto.

## Elección técnica

| Opción | Aplicación al proyecto |
| --- | --- |
| [Angular](https://angular.dev/overview) con Bootstrap | Facilita establecer convenciones comunes para formularios y servicios en un equipo de cuatro personas. Es viable para las pantallas descritas. |
| [React](https://react.dev/learn) con TypeScript y Bootstrap | Permite empezar con componentes de pedido, catálogo y perfil, reutilizar el selector de mesas y el carrito en dos vistas y mantener la lógica de simulación en funciones comprobables. |
| [Capacitor](https://capacitorjs.com/docs) para Android | Empaqueta los recursos web locales y permite incorporar después un complemento SQLite. Se reutiliza la interfaz de cliente con navegación táctil. |

Se eligió React porque el repositorio partía sin interfaz y los primeros flujos comparten pequeños componentes y estado local. Combinar Angular y React duplicaría las herramientas de compilación y la gestión del estado sin aportar un flujo adicional. Bootstrap aporta las utilidades, los controles de formulario y las tablas. El CSS propio define la cuadrícula, las fichas de comanda y los puntos de cambio entre escritorio y teléfono.

El enunciado usa «Angular-React» y la regla 11.g exige C# de manera general. Se interpretó que React satisface el requisito de interfaz y que C# corresponde al servicio del Sprint 2. Conviene confirmar la interpretación con el docente antes de la evaluación.

## Referentes y diseño

- [SolverMedia](https://www.solvermedia.com/software-restaurantes-cafeterias-y-tpv-hosteleria.html) muestra gestión táctil de mesas, comandas y envío a cocina. RestTEC agrupa los pedidos por mesa, indica su antigüedad y permite filtrar por estado con texto y color.
- [POS Restaurantes Costa Rica](https://posrestaurantes.com/) describe el recorrido desde la mesa hasta el cobro y la división de cuentas. RestTEC lo aplica a la selección de unidades y al saldo pendiente. El formato monetario es el colón costarricense.
- El menú usa fotografías generadas para el proyecto. Los platos añadidos sin foto usan un icono. Las fuentes, iconos y el catálogo de ubicaciones de Costa Rica se incluyen en la aplicación.

## Cobertura y archivos

| Enunciado | Implementación de interfaz | Código en frontend/src |
| --- | --- | --- |
| Pág. 1, acceso común | Correo y contraseña de demostración, perfiles de prueba, cierre de sesión y acceso de cliente | App.tsx, Accounts.tsx |
| Págs. 1 y 2, administración | Restaurantes, empleados, asignación y desasignación, mesas por sede, teléfonos y listas de dirección encadenadas | Admin.tsx, Accounts.tsx |
| Pág. 2, gerencia | Pedidos activos en orden cronológico, plano y comanda, platos e ingredientes, once categorías, menú, precios y costos por sede, facturas parciales y consecutivos | Floor.tsx, Orders.tsx, Checkout.tsx, Catalog.tsx, fixtures.ts |
| Págs. 2 y 3, informes | Diez primeros por unidades, ganancia, valoración y pedidos de clientes. Exportación local con jsPDF | Rankings.tsx, reports.ts |
| Pág. 3, cliente | Alta, edición y baja, restaurantes, mesas con horario y capacidad, comensales, carrito, confirmación, seguimiento y calificación con fecha y usuario | Accounts.tsx, Purchase.tsx, Kitchen.tsx |
| Págs. 3 y 4, cocina | Agrupación por chef y sin asignar, toma de pedidos, cuenta atrás y confirmación manual | Kitchen.tsx, model.ts |

## Decisiones de simulación

1. Los datos de prueba se generan en el primer acceso. La web abre una sesión de gerencia de demostración. El acceso móvil comienza en el inicio de sesión. Las pestañas con el mismo origen comparten los cambios de localStorage. Un teléfono y una computadora tienen almacenes independientes.
2. La demostración abre el plano y el inicio de sesión de gerencia abre los pedidos cronológicos. El plano agrupa las mesas 1–12 en el salón y los números mayores en la terraza. Es una distribución de ejemplo. Se comprueban ocupación, reserva y capacidad. Una reserva bloquea la mesa hasta liberarla manualmente. El horario es informativo para permitir la demostración a cualquier hora.
3. Cada línea conserva precio y costo al confirmar. El tiempo estimado en minutos es el tiempo base más un minuto por cada tres ingredientes o fracción. Al tomar el pedido se añaden dos minutos por cada otra comanda en preparación del chef en la sede. Los coeficientes son provisionales. La hora estimada se calcula desde la creación. Al agotarse el tiempo se solicita la confirmación del chef.
4. Gerencia marca la entrega cuando se confirman los platos. El cliente solo ve sus pedidos en la vista y puede valorar cada entrega una vez. Cada plato recibe la nota del pedido. La mesa se libera al registrar la entrega y facturar todas las unidades. En caja se pueden repartir unidades entre facturas. Efectivo exige un monto suficiente y calcula el cambio. Tarjeta y SINPE simulan el importe exacto. La confirmación registra el comprobante localmente.
5. Los informes suman las operaciones de la demo al historial ficticio de las tres sedes de ejemplo. Las sedes nuevas empiezan sin historial. La ganancia se calcula por unidades facturadas y margen unitario. Las facturas carecen de validez fiscal.
6. El prototipo usa perfiles ficticios. Para registros nuevos se guarda un verificador local de contraseña con Web Crypto, disponible en localhost o HTTPS. Los atajos por rol son deliberados. El filtrado local no garantiza privacidad frente a quien tenga acceso al dispositivo. El sistema real deberá validar identidad y autorización por cliente en el servidor y resolver conflictos de escritura simultánea.

## Plan del curso y límites

| Fecha del enunciado | Alcance |
| --- | --- |
| 4 de enero de 2027 | Sprint 1. Vistas web, móvil, PDF de prueba y modelos conceptual y relacional. Los modelos quedan fuera de esta implementación de interfaz. |
| 16 de enero de 2027 | Sprint 2. C# y .NET, SQL Server, IIS local sin nube ni ASPX, SQLite móvil y sincronización mediante API, reportes con datos reales. |
| 30 de enero de 2027 | Sprint 3. PostgreSQL y despliegue en Azure. El enunciado también asigna las valoraciones a MongoDB. |

Las páginas 5 y 6 requieren integración, código documentado, manual de usuario, instalación y documentación técnica en PDF, plan de trabajo, minutas y bitácora individual. La evaluación asigna 70 % a funcionalidades, 20 % a documentación y 10 % a defensa, con hasta 30 minutos de exposición. El equipo debe comprobar los requisitos de entrega, acceso al repositorio, compilación y asistencia. La página 7 recoge referencias de Angular y Bootstrap. Este análisis y el historial de Git permiten rastrear la implementación. Cada integrante debe completar las evidencias reales de su participación.

## Verificación

Se verificaron cinco pruebas de lógica y seis recorridos de interfaz sobre la compilación de producción en Edge. Se revisaron los cuatro PDF y la disposición móvil en un ancho de 375 píxeles. La prueba sin red parte de una aplicación abierta, confirma localmente y comprueba la persistencia después de recuperar la conexión. El proyecto Android se sincronizó con Capacitor. La compilación nativa y la prueba en dispositivo requieren un entorno con SDK Android y JDK 21.
