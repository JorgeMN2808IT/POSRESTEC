# POSRESTEC

**RestTEC · CE3101 · Sprint 1**

Interfaz de punto de venta y cliente Android con React, TypeScript, Bootstrap, HTML5 y CSS3. El proyecto usa datos ficticios locales. La API y los motores de datos corresponden a etapas posteriores.

## Ejecutar en local

Entorno probado con Node.js 24 y pnpm 11. Desde Git Bash, en la raíz del repositorio, ejecuta lo siguiente.

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Abre la dirección que imprime Vite. Estos enlaces usan su puerto habitual.

| Acceso | Qué permite hacer |
| --- | --- |
| [Inicio de sesión](http://localhost:5173/) | Abre directamente la pantalla de inicio de sesión (correo y contraseña, registro de cliente y perfiles de prueba). |
| [Acceso directo al login](http://localhost:5173/#login) | Mismo acceso de inicio de sesión. |
| [Cliente móvil](http://localhost:5173/#cliente) | Solo muestra el acceso de clientes. Funciona en otra pestaña del mismo navegador para simular el teléfono. |

Las cuentas de prueba usan la contraseña `RestTEC1`. Los correos son `admin@resttec.test`, `gerencia@resttec.test`, `chef@resttec.test`, `pablo@resttec.test`, `cliente@resttec.test` y `natalia@resttec.test`. Usa únicamente datos ficticios. La demostración permite cambiar de identidad y guarda el estado en el navegador. Para una sesión limpia, abre una ventana privada nueva.

## Probar el punto de venta

En una sesión nueva, inicia sesión como **Gerencia · Sofía**, abre **Mesas** y selecciona la **mesa 04** de La Casona. En escritorio y tableta horizontal verás la comanda junto al plano. En pantallas de hasta 850 px toca la mesa para abrir la comanda.

1. Pulsa **Dividir → Pasar todo** y devuelve un casado a la izquierda. Cada pulsación mueve una unidad.
2. Pulsa **Continuar al cobro**. De los ₡16 700 originales, esta factura incluye ₡11 500. Ingresa 15000 en efectivo y verifica que el cambio sea ₡3 500.
3. Pulsa **Cobrar** y luego **Confirmar pago**. Quedan ₡5 200 en la mesa. Abre **Facturación** para consultar el comprobante.
4. Regresa a la mesa y pulsa **Cobrar** para liquidar el saldo. La mesa se libera cuando la cuenta está pagada y se ha marcado la entrega.

Efectivo, tarjeta y SINPE son simulaciones locales. Usa solo referencias ficticias.

## Recorrido de prueba

1. Abre el tablero y el cliente en dos pestañas del mismo origen. En el cliente elige a Valeria, La Casona y una mesa libre. Agrega dos casados, revisa el carrito y confirma.
2. En el tablero elige **Cambiar perfil → Chef · Diego**. Busca la comanda en **Sin asignar**, tómala y confirma el plato. La otra pestaña muestra el avance.
3. Cambia a **Gerencia · Sofía**. En **Ver pedido** marca la entrega. Valeria ya puede calificar el pedido.
4. En **Facturación** abre la mesa, pasa una unidad a **Esta factura** y pulsa **Continuar al cobro → Exacto → Cobrar → Confirmar pago**. Repite con la unidad pendiente y comprueba los dos consecutivos.
5. En **Reportes** elige cada clasificación y descarga su PDF. Hay [cuatro muestras](Documentación/Reportes/) en el repositorio.
6. En **Administración** crea un restaurante y sus mesas. Asigna a los empleados desde **Editar y asignar** para que puedan elegir la nueva sede. Desde Gerencia edita precios y costos en **Menú**.

## Android

El proyecto nativo está en [frontend/android](frontend/android). Usa JDK 21 y Android SDK 36. Ejecuta estos comandos desde `frontend` tras instalar las dependencias y después de cambiar la interfaz.

```bash
pnpm android
pnpm exec cap open android
```

El primer comando compila la web y sincroniza los recursos locales. El segundo abre Android Studio. Con el SDK configurado también puedes usar `cd android && ./gradlew assembleDebug` en Git Bash. La salida esperada es `app/build/outputs/apk/debug/app-debug.apk`. La verificación de este sprint cubre la compilación web y la sincronización. Queda pendiente compilar y probar el APK en un entorno con el SDK.

## Pruebas

Desde `frontend` ejecuta `pnpm test` para la lógica y `pnpm build` para verificar TypeScript y crear la versión de producción. Con Microsoft Edge instalado, ejecuta `RESTTEC_BROWSER=msedge pnpm e2e` en Git Bash. También puedes instalar Chromium con `pnpm exec playwright install chromium` y ejecutar `pnpm e2e`. La suite sirve la compilación en el puerto local 4181 y deja los PDF descargados en `test-results`.

Consulta el [análisis del enunciado y las decisiones del Sprint 1](Documentación/Sprint-1.md).
