import { test, expect, type Page } from "@playwright/test";

async function enterPos(p: Page) {
  await p.goto("/");
  await expect(p.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  await p.getByText("Perfiles de prueba").click();
  await button(p, /Gerencia · Sofía/).click();
  await button(p, "Mesas").click();
}
test("una mesa libre conserva la cantidad de comensales al tomar el pedido", async ({
  page: p,
}) => {
  await enterPos(p);
  await button(p, "Libres").click();
  await button(p, /Mesa 03 · Libre/).click();
  await button(p, "Más personas").click();
  await button(p, "Nuevo pedido").click();
  await button(p, "Agregar Casado").click();
  await capture(p, "nuevo");
  await button(p, /Ver carrito/).click();
  await button(p, "Confirmar pedido").click();
  await capture(p, "pedidos");
  await button(p, "Mesas").click();
  await button(p, /Mesa 03 · Ocupada/).click();
  await expect(p.locator(".ticket-head")).toContainText("2 personas");
});
const button = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
async function capture(p: Page, name: string) {
  if (process.env.RESTTEC_SNAPSHOTS)
    await p.screenshot({
      path: "test-results/" + name + ".png",
      animations: "disabled",
    });
}
test("caja divide por unidad, calcula el cambio y conserva el saldo tras recargar", async ({
  page: p,
}) => {
  await enterPos(p);
  await expect(button(p, /Mesa 04 · Ocupada/)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await capture(p, "plano");
  await button(p, "Dividir").click();
  await expect(button(p, "Continuar al cobro")).toBeDisabled();
  await button(p, "Pasar todo").click();
  await button(p, "Devolver Casado").click();
  await capture(p, "division");
  await button(p, "Continuar al cobro").click();
  await expect(button(p, /Cobrar ₡/)).toBeDisabled();
  for (const n of ["1", "5", "00", "0"]) await button(p, n).click();
  await expect(p.getByLabel("Dinero recibido")).toHaveValue("15000");
  await capture(p, "caja");
  await button(p, /Cobrar ₡/).click();
  await expect(p.getByRole("dialog")).toContainText(/Cambio\s*₡\s*3\s?500/);
  await capture(p, "confirmar");
  await button(p, "Volver").click();
  await button(p, /Cobrar ₡/).click();
  await button(p, "Confirmar pago").click();
  await p.reload();
  await expect(p.locator(".grand")).toContainText(/5\s?200/);
  await button(p, "Cobrar").click();
  await button(p, "SINPE").click();
  await button(p, /Cobrar ₡/).click();
  await button(p, "Confirmar pago").click();
  await expect(p.getByText(/Cuenta pagada. Falta/)).toBeVisible();
  await button(p, "Marcar entregado").click();
  await expect(button(p, /Mesa 04 · Libre/)).toBeVisible();
});
test("plano táctil permite reservar y cobrar en una pantalla estrecha", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 1024, height: 768 });
  await enterPos(p);
  await capture(p, "tablet");
  await expect(button(p, "Cobrar")).toBeInViewport({ ratio: 1 });
  await button(p, "Terraza").click();
  await button(p, "Reservar mesa").click();
  await button(p, "Reservadas").click();
  await expect(button(p, /Mesa 13 · Reservada/)).toBeVisible();
  await button(p, "Liberar reserva").click();
  await button(p, "Salón principal").click();
  await p.setViewportSize({ width: 390, height: 844 });
  await capture(p, "movil");
  await button(p, /Mesa 04 · Ocupada/).click();
  await button(p, "Cobrar").click();
  await button(p, "Exacto").click();
  await capture(p, "pago-movil");
  await button(p, /Cobrar ₡/).click();
  await button(p, "Confirmar pago").click();
  await expect(p.getByRole("dialog")).toContainText("Cuenta pagada");
});
