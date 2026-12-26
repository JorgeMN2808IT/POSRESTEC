import { test } from "node:test";
import assert from "node:assert/strict";
import { seed } from "../src/fixtures.ts";
import {
  active,
  balance,
  bill,
  createOrder,
  dueAt,
  formatTimer,
  free,
  orderCountdown,
  paid,
  percent,
  stateOf,
  take,
  total,
} from "../src/model.ts";
import { ranking } from "../src/reports.ts";

test("un cobro inconsistente no modifica el saldo ni consume un consecutivo", () => {
  const d = seed(),
    o = d.orders[0];
  for (const payment of [
    { method: "Efectivo", received: 5000, change: -200 },
    { method: "Efectivo", received: 6000, change: 0 },
    { method: "Tarjeta", received: 6000, change: 800 },
  ])
    assert.throws(() => bill(d, o.id, [1, 0, 0], payment), /monto recibido/);
  assert.equal(balance(o), 16700);
  assert.equal(d.bills.length, 0);
  assert.equal(
    bill(d, o.id, [1, 0, 0], {
      method: "Efectivo",
      received: 6000,
      change: 800,
    }).number,
    1,
  );
  assert.equal(balance(o), 11500);
});

test("las seis opciones obligatorias figuran en cada menú", () => {
  const d = seed();
  assert.equal(d.dishes.filter((i) => i.required).length, 6);
  for (const s of d.sites)
    for (const i of d.dishes.filter((i) => i.required))
      assert(s.menu.some((m) => m.dish === i.id));
});
test("rechaza mesa ocupada, exceso de personas y carrito vacío", () => {
  const d = seed();
  for (const [n, g, c] of [
    [4, 1, { 1: 1 }],
    [3, 8, { 1: 1 }],
    [3, 2, {}],
  ])
    assert.throws(() => createOrder(d, d.sites[0], n, g, 4, c));
  assert(free(d.orders, 2, 4));
});
test("el tiempo se ajusta a la carga del chef y el reloj no completa los platos", () => {
  const d = seed(),
    o = createOrder(d, d.sites[0], 3, 1, 4, { 1: 1 });
  d.orders.push(o);
  const base = o.items[0].minutes;
  assert(base > d.dishes[0].minutes);
  take(d, o.id, 2);
  assert(o.items[0].minutes > base);
  assert.equal(percent(o, o.items[0], o.created), 100);
  assert.equal(percent(o, o.items[0], o.created + 3600000), 0);
  assert.equal(stateOf(o), "En preparación");
  o.items[0].done = true;
  assert.equal(stateOf(o), "Listo");
});
test("divide unidades, evita doble cobro y lleva consecutivos por sede", () => {
  const d = seed(),
    o = d.orders[0];
  const before = ranking(d, 1, 0)[0].value;
  const first = bill(d, o.id, [1, 0, 0]);
  assert(!paid(o));
  assert.throws(() => bill(d, o.id, [2]));
  assert.throws(() => bill(d, o.id, [0]));
  const second = bill(d, o.id, [1, 1, 1]);
  assert.equal(second.number, 2);
  assert.equal(total(first.items) + total(second.items), total(o.items));
  assert.equal(ranking(d, 1, 0)[0].value, before + 2);
  assert(active(o));
  o.delivered = Date.now();
  assert(!active(o));
  const other = createOrder(d, d.sites[1], 1, 1, 4, { 1: 1 });
  d.orders.push(other);
  assert.equal(bill(d, other.id, [1]).number, 1);
});
test("los cuatro informes de prueba están ordenados y limitados a diez filas", () => {
  for (let k = 0; k < 4; k++) {
    const rows = ranking(seed(), 1, k);
    assert.equal(rows.length, 10);
    assert(rows.every((r, i) => !i || rows[i - 1].value >= r.value));
  }
});
test("calcula el cronómetro de salida y registra la duración de facturación", () => {
  const d = seed(),
    o = createOrder(d, d.sites[0], 3, 2, 4, { 1: 1 }, 1000000);
  d.orders.push(o);
  const target = dueAt(o);
  assert.equal(target, o.created + o.items[0].minutes * 60000);
  assert.equal(formatTimer(0), "00:00");
  assert.equal(formatTimer(125000), "02:05");
  assert.equal(formatTimer(3723000), "1:02:03");
  assert.equal(orderCountdown(o, target - 600000).state, "active");
  assert.equal(orderCountdown(o, target - 120000).state, "soon");
  assert.equal(orderCountdown(o, target + 90000).state, "overdue");
  assert.equal(orderCountdown(o, target + 90000).overdueMs, 90000);
  o.items[0].done = true;
  assert.equal(orderCountdown(o, target + 90000).state, "ready");
  o.delivered = target + 120000;
  assert.equal(orderCountdown(o, target + 180000).state, "delivered");
  const inv = bill(
    d,
    o.id,
    [1],
    { method: "Tarjeta", received: o.items[0].price, change: 0 },
    42000,
  );
  assert.equal(inv.durationMs, 42000);
});
