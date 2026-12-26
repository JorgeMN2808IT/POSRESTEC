import type { Data } from "./model.ts";
export const metrics = [
  "Platos más vendidos",
  "Platos con mayor ganancia",
  "Platos mejor valorados",
  "Clientes con más pedidos",
];
export const units = ["Unidades", "Ganancia (CRC)", "Nota sobre 5", "Pedidos"];
export const formatMetric = (n: number, k: number) =>
  n.toLocaleString("es-CR", {
    minimumFractionDigits: k === 2 ? 2 : 0,
    maximumFractionDigits: 2,
  });

// El historial ficticio es independiente del menú actual. Las ventas nuevas se suman al emitir factura.
const history = [
  "Casado",
  "Arroz con pollo",
  "Gallo pinto",
  "Olla de carne",
  "Sopa de albóndigas",
  "Sopa de mondongo",
  "Ensalada de pollo",
  "Flan de caramelo",
  "Capuchino",
  "Empanada de queso",
];
const people = [
  "Valeria Rojas",
  "Natalia Ruiz",
  "José Arias",
  "Andrea Mora",
  "Manuel Cruz",
  "Paola Díaz",
  "Carlos Sánchez",
  "Daniel Solís",
  "Laura Soto",
  "David Castro",
];
export function ranking(data: Data, site: number, k: number) {
  const values = new Map<string, { sum: number; count: number }>();
  const add = (name: string, n: number, count = 1) => {
    const value = values.get(name) ?? { sum: 0, count: 0 };
    values.set(name, { sum: value.sum + n, count: value.count + count });
  };
  if (site <= 3)
    (k === 3 ? people : history).forEach((name, i) => {
      const sales =
        [184, 162, 156, 106, 93, 67, 84, 121, 143, 73][i] + site * (i % 4);
      const profit = [2860, 2475, 1760, 2695, 2090, 2310, 2145, 990, 880, 660][
        i
      ];
      add(
        name,
        [sales, sales * profit, 493 - ((i * 17) % 63), 38 - i * 3 + site][k],
        100,
      );
    });
  for (const b of data.bills.filter((b) => b.site === site)) {
    for (const item of b.items) {
      if (k === 0) add(item.name, item.qty);
      if (k === 1) add(item.name, item.qty * (item.price - item.cost));
    }
  }
  for (const o of data.orders.filter((o) => o.site === site)) {
    if (k === 2 && o.feedback)
      for (const i of o.items) add(i.name, o.feedback.stars);
    if (k === 3) {
      const user = data.users.find(
        (u) => u.id === o.user && u.role === "Cliente",
      );
      if (user) add(user.name + " " + user.last, 1);
    }
  }
  return Array.from(values, ([name, v]) => ({
    name,
    value: k === 2 ? v.sum / v.count : v.sum,
  }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
}
export async function exportReport(data: Data, site: number, k: number) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  const rows = ranking(data, site, k);
  const venue = data.sites.find((s) => s.id === site)!;
  pdf.setFillColor("#103b32").rect(0, 0, 210, 58, "F");
  pdf
    .setFont("helvetica", "bold")
    .setTextColor("#ff915c")
    .setFontSize(15)
    .text("RestTEC", 18, 17);
  pdf
    .setTextColor("#ffffff")
    .setFontSize(22)
    .text("Top 10 | " + metrics[k], 18, 34);
  pdf
    .setFont("helvetica", "normal")
    .setFontSize(11)
    .text(
      venue.name.slice(0, 50) +
        "   /   " +
        new Date().toLocaleDateString("es-CR"),
      18,
      46,
    );
  pdf
    .setTextColor("#103b32")
    .setFont("helvetica", "bold")
    .text("N.º", 18, 74)
    .text(k === 3 ? "Cliente" : "Plato", 37, 74)
    .text(units[k], 192, 74, { align: "right" });
  rows.forEach((row, i) => {
    const y = 86 + i * 16;
    if (i % 2 === 0)
      pdf.setFillColor("#f0f5f2").roundedRect(14, y - 8, 182, 14, 2, 2, "F");
    pdf
      .setFont("helvetica", "normal")
      .text(String(i + 1), 18, y)
      .text(row.name, 37, y, { maxWidth: 102 });
    pdf
      .setFont("helvetica", "bold")
      .text(formatMetric(row.value, k).replaceAll(/\s/g, " "), 192, y, {
        align: "right",
      });
  });
  if (!rows.length) pdf.text("Sin datos para este restaurante.", 18, 90);
  pdf.setTextColor("#53665f").setFont("helvetica", "normal").setFontSize(10);
  pdf.text(
    [
      "Unidades facturadas por plato.",
      "Precio de venta menos costo, por cada unidad facturada.",
      "Cada plato recibe la nota del pedido al que pertenece.",
      "Pedidos registrados por cliente.",
    ][k],
    18,
    259,
  );
  pdf.setDrawColor("#d0dcd6").line(18, 267, 192, 267);
  pdf
    .text("Datos de prueba   /   CE3101   /   Sprint 1", 18, 278)
    .text("1 / 1", 192, 278, { align: "right" });
  pdf.save(
    "RestTEC-" +
      ["ventas", "ganancias", "valoraciones", "clientes"][k] +
      ".pdf",
  );
}
