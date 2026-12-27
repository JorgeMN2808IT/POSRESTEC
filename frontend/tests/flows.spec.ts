import { test, expect, type Page } from "@playwright/test";
const button = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
async function enterManager(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  await page.getByText("Perfiles de prueba").click();
  await button(page, /Gerencia · Sofía/).click();
}
test("el cliente puede confirmar la compra sin red tras abrir la aplicación", async ({
  page,
  context,
}) => {
  await page.goto("/#cliente");
  await button(page, /Cliente · Valeria/).click();
  await context.setOffline(true);
  await expect(page.getByText(/Sin conexión/)).toBeVisible();
  await button(page, /Café Central/).click();
  await button(page, /Mesa 01/).click();
  await button(page, "Agregar Casado").click();
  await button(page, /Ver carrito/).click();
  await button(page, "Confirmar pedido").click();
  await expect(page.getByText("Pedido #1051", { exact: true })).toBeVisible();
  await context.setOffline(false);
  await page.reload();
  await page.locator("aside").getByText("Mis pedidos").click();
  await expect(page.getByText("Pedido #1051", { exact: true })).toBeVisible();
});
test("cambiar un precio solo afecta el menú de la sede seleccionada", async ({
  page,
}) => {
  await enterManager(page);
  await button(page, "Menú").click();
  const card = page.getByRole("article").filter({ hasText: "Casado" });
  await expect(card.getByText("Quitar")).toHaveCount(0);
  await card.getByText("Editar").click();
  await page.getByLabel(/Precio/).fill("8300");
  await button(page, "Guardar en menú").click();
  await expect(card).toContainText(/8\s?300/);
  await page
    .getByLabel("Restaurante", { exact: true })
    .selectOption({ label: "Café Central" });
  await button(page, "Menú").click();
  await expect(card).toContainText(/5\s?300/);
});
test("filtra pedidos y descarga cuatro reportes", async ({ page }) => {
  await enterManager(page);
  await button(page, /Pedidos/).click();
  await expect(page.getByRole("article")).toHaveCount(9);
  await button(page, /Pendientes/).click();
  await expect(page.getByRole("article")).toHaveCount(3);
  await button(page, "Reportes").click();
  for (const name of ["Ventas", "Ganancias", "Valoraciones", "Clientes"]) {
    await button(page, name).click();
    await expect(page.getByRole("row")).toHaveCount(11);
    const upcoming = page.waitForEvent("download");
    await button(page, "Descargar PDF").click();
    const download = await upcoming;
    await download.saveAs("test-results/" + download.suggestedFilename());
    expect(await download.failure()).toBeNull();
  }
});
test("cliente móvil, chef y gerencia comparten el pedido hasta el cobro y la valoración", async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  const client = await context.newPage();
  await client.setViewportSize({ width: 375, height: 812 });
  await client.goto("/#cliente");
  await button(client, /Cliente · Valeria/).click();
  await button(client, /La Casona/).click();
  await button(client, "Aumentar comensales").click();
  await button(client, /Mesa 03/).click();
  await button(client, "Agregar Casado").click();
  await button(client, "Aumentar Casado").click();
  await button(client, /Ver carrito/).click();
  await button(client, "Confirmar pedido").click();
  await expect(client.getByText("Pedido #1051", { exact: true })).toBeVisible();
  await expect(client.getByText("Pedido #1043", { exact: true })).toHaveCount(
    0,
  );
  await page.bringToFront();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  await page.getByText("Perfiles de prueba").click();
  await button(page, /Chef · Diego/).click();
  const ticket = page.getByRole("article").filter({ hasText: "#1051" });
  await ticket.getByText("Tomar pedido").click();
  await ticket.getByText("Confirmar plato listo").click();
  await expect(client.getByText("Listo", { exact: true })).toHaveCount(2);
  await button(page, "Cambiar perfil").click();
  await button(page, /Gerencia ·/).click();
  await ticket.getByText("Ver pedido").click();
  await button(page, "Marcar entregado").click();
  await client.bringToFront();
  await button(client, "Calificar pedido").click();
  await button(client, "5 estrellas").click();
  await client.getByLabel("Comentario").fill("Excelente servicio");
  await button(client, "Enviar calificación").click();
  await expect(client.getByText("Excelente servicio")).toBeVisible();
  await page.bringToFront();
  await ticket.getByText("Ver pedido").click();
  await button(page, "Facturar o dividir cuenta").click();
  await button(page, "Pasar Casado").click();
  await button(page, "Continuar al cobro").click();
  await button(page, "Exacto").click();
  await button(page, /Cobrar ₡/).click();
  await button(page, "Confirmar pago").click();
  await ticket.getByText("Ver pedido").click();
  await button(page, "Facturar o dividir cuenta").click();
  await button(page, "Pasar todo").click();
  await button(page, "Continuar al cobro").click();
  await button(page, "Tarjeta").click();
  await button(page, /Cobrar ₡/).click();
  await button(page, "Confirmar pago").click();
  await expect(ticket).toHaveCount(0);
  await button(page, "Facturación").click();
  await expect(button(page, /Pedido #1051/)).toHaveCount(2);
});
test("administración crea una mesa y valida la duplicación", async ({
  page,
}) => {
  await page.goto("/#login");
  await page.getByLabel("Correo electrónico").fill("admin@resttec.test");
  await page.getByLabel("Contraseña").fill("RestTEC1");
  await button(page, "Ingresar").click();
  await button(page, "Mesas").click();
  for (let n = 0; n < 2; n++) {
    await button(page, "Nueva mesa").click();
    await page.getByLabel("Número").fill("21");
    await page.getByLabel("Capacidad").fill("5");
    await button(page, "Guardar mesa").click();
    if (!n) await expect(page.getByText("Mesa 21")).toBeVisible();
  }
  await expect(page.getByRole("alert")).toContainText("ya existe");
});
test("registro local y reingreso del cliente", async ({ page }) => {
  await page.goto("/#cliente");
  await button(page, "Crear cuenta de cliente").click();
  const form = page.getByRole("dialog");
  for (const [key, text] of Object.entries({
    name: "Ana",
    last: "Solís",
    document: "109000900",
    phone: "88881111",
    birth: "1999-08-21",
    email: "ana@example.test",
    password: "demo1234",
  })) {
    await form.locator("input[name=" + key + "]").fill(text);
  }
  for (const name of ["province", "canton", "district"])
    await form.locator("select[name=" + name + "]").selectOption({ index: 1 });
  await form.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText("Elige un restaurante")).toBeVisible();
  await page.locator("header").getByRole("button", { name: "Perfil" }).click();
  await page.locator("main").getByText("Cerrar sesión").click();
  await page.getByLabel("Correo electrónico").fill("ana@example.test");
  await page.getByLabel("Contraseña").fill("demo1234");
  await button(page, "Ingresar").click();
  await expect(page.getByText("Elige un restaurante")).toBeVisible();
});
