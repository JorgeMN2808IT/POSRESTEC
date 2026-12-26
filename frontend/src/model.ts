export type Address = { province: string; canton: string; district: string };
export type Role = "Gerencia" | "Administración" | "Chef" | "Cliente";
export type User = Address & {
  id: number;
  name: string;
  last: string;
  email: string;
  phone: string;
  birth: string;
  document: string;
  role: Role;
  salary: number;
  sites: number[];
  secret?: string;
};
export type Dish = {
  id: number;
  name: string;
  description: string;
  ingredients: string[];
  categories: string[];
  minutes: number;
  kcal: number;
  photo?: number;
  required: boolean;
};
export type Option = { dish: number; cost: number; price: number };
export type Table = {
  number: number;
  capacity: number;
  period: string;
  reserved?: boolean;
};
export type Site = Address & {
  id: number;
  name: string;
  phone: string;
  manager: string;
  capacity: number;
  tables: Table[];
  menu: Option[];
  nextBill: number;
};
export type Item = {
  dish: number;
  name: string;
  photo?: number;
  price: number;
  cost: number;
  minutes: number;
  qty: number;
  done: boolean;
  billed: number;
};
export type Order = {
  id: number;
  site: number;
  table: number;
  guests: number;
  user: number;
  created: number;
  chef?: number;
  items: Item[];
  delivered?: number;
  feedback?: { user: number; date: number; stars: number; comment: string };
};
export type Payment = {
  method: "Efectivo" | "Tarjeta" | "SINPE";
  received: number;
  change: number;
  reference?: string;
};
export type Invoice = {
  payment?: Payment;
  number: number;
  site: number;
  order: number;
  created: number;
  durationMs?: number;
  items: Item[];
};
export type Data = {
  sites: Site[];
  users: User[];
  dishes: Dish[];
  orders: Order[];
  bills: Invoice[];
};
export const categories = [
  "Desayunos",
  "Almuerzos",
  "Cenas",
  "Ensaladas",
  "Postres",
  "Café",
  "Cerveza",
  "Vino",
  "Licor",
  "Panadería",
  "Aperitivos",
];
export const money = (n: number) => "₡" + n.toLocaleString("es-CR");
export const clock = (time: number) =>
  new Date(time).toLocaleTimeString("es-CR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
export const clockSeconds = (time: number) =>
  new Date(time).toLocaleTimeString("es-CR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
export const pad = (n: number) => String(n).padStart(2, "0");
export const formatTimer = (ms: number) => {
  const secs = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};
export const dueAt = (o: Order) => {
  const pending = o.items.filter((i) => !i.done);
  const list = pending.length ? pending : o.items;
  const maxMinutes = Math.max(0, ...list.map((i) => i.minutes));
  return o.created + maxMinutes * 60000;
};
export const orderCountdown = (o: Order, now: number) => {
  const target = dueAt(o);
  if (o.delivered)
    return {
      state: "delivered" as const,
      remainingMs: 0,
      overdueMs: 0,
      target,
      progress: 100,
    };
  if (o.items.every((i) => i.done))
    return {
      state: "ready" as const,
      remainingMs: 0,
      overdueMs: 0,
      target,
      progress: 100,
    };
  const totalMs = Math.max(60000, target - o.created);
  const diff = target - now;
  if (diff <= 0)
    return {
      state: "overdue" as const,
      remainingMs: 0,
      overdueMs: -diff,
      target,
      progress: 100,
    };
  const progress = Math.min(
    99,
    Math.max(0, Math.round(((totalMs - diff) / totalMs) * 100)),
  );
  const state = diff <= 300000 ? ("soon" as const) : ("active" as const);
  return { state, remainingMs: diff, overdueMs: 0, target, progress };
};
export const sinceLabel = (from: number, now: number) => {
  const secs = Math.max(0, Math.floor((now - from) / 1000));
  if (secs < 60) return `hace ${secs} s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `hace ${mins} min`;
  const h = Math.floor(mins / 60);
  return `hace ${h} h ${mins % 60} min`;
};
export const total = (items: Item[]) =>
  items.reduce((n, i) => n + i.price * i.qty, 0);
export const paid = (o: Order) => o.items.every((i) => i.qty === i.billed);
export const balance = (o: Order) =>
  o.items.reduce((s, i) => s + (i.qty - i.billed) * i.price, 0);
export const active = (o: Order) => !o.delivered || !paid(o);
export const stateOf = (o: Order) =>
  o.delivered
    ? "Entregado"
    : o.items.every((i) => i.done)
      ? "Listo"
      : o.chef
        ? "En preparación"
        : "Pendiente";
export const free = (orders: Order[], site: number, table: number) =>
  !orders.some((o) => o.site === site && o.table === table && active(o));
export const nextId = (list: { id: number }[]) =>
  Math.max(0, ...list.map((i) => i.id)) + 1;
export const remaining = (o: Order, i: Item, now: number) =>
  i.done ? 0 : Math.max(0, o.created + i.minutes * 60000 - now);
export const percent = (o: Order, i: Item, now: number) =>
  Math.ceil((remaining(o, i, now) * 100) / (i.minutes * 60000));

// La comanda conserva la descripción corta y los precios vigentes al confirmar.
export function createOrder(
  data: Data,
  site: Site,
  table: number,
  guests: number,
  user: number,
  cart: Record<number, number>,
  created = Date.now(),
): Order {
  const seat = site.tables.find((t) => t.number === table);
  if (
    !seat ||
    seat.reserved ||
    guests < 1 ||
    !Number.isInteger(guests) ||
    guests > seat.capacity ||
    !free(data.orders, site.id, table)
  )
    throw Error("Selecciona una mesa disponible para el grupo.");
  const items = site.menu
    .filter((m) => cart[m.dish] > 0)
    .map((m) => {
      const d = data.dishes.find((d) => d.id === m.dish)!;
      return {
        ...m,
        qty: cart[d.id],
        name: d.name,
        photo: d.photo,
        minutes: d.minutes + Math.ceil(d.ingredients.length / 3),
        billed: 0,
        done: false,
      };
    });
  if (!items.length) throw Error("Agrega un plato al carrito.");
  return {
    id: nextId(data.orders),
    site: site.id,
    table,
    guests,
    user,
    items,
    created,
  };
}
// Al conocer al chef ajustamos la estimación sin mover la hora de inicio del pedido.
export function take(data: Data, id: number, chef: number) {
  const order = data.orders.find((o) => o.id === id)!;
  if (order.chef) return;
  const load = data.orders.filter(
    (o) =>
      o.site === order.site && o.chef === chef && o.items.some((i) => !i.done),
  ).length;
  order.chef = chef;
  for (const i of order.items) i.minutes += load * 2;
}
export function bill(
  data: Data,
  id: number,
  qty: number[],
  payment?: Payment,
  durationMs?: number,
) {
  const o = data.orders.find((o) => o.id === id)!;
  const site = data.sites.find((r) => r.id === o.site)!;
  const items = o.items.map((i, k) => ({ ...i, qty: qty[k] ?? 0 }));
  if (
    !items.some((i) => i.qty) ||
    items.some(
      (i, k) =>
        !Number.isInteger(i.qty) ||
        i.qty < 0 ||
        i.qty > o.items[k].qty - i.billed,
    )
  )
    throw Error("Revisa las cantidades por facturar.");
  const due = total(items);
  if (
    payment &&
    (!Number.isSafeInteger(payment.received) ||
      payment.received < due ||
      payment.received - due !== payment.change ||
      (payment.method !== "Efectivo" && payment.change !== 0))
  )
    throw Error("El monto recibido no corresponde al cobro.");
  items.forEach((i, k) => (o.items[k].billed += i.qty));
  const invoice: Invoice = {
    number: site.nextBill++,
    payment,
    order: o.id,
    site: site.id,
    created: Date.now(),
    ...(durationMs !== undefined ? { durationMs } : {}),
    items: items.filter((i) => i.qty),
  };
  data.bills.unshift(invoice);
  return invoice;
}
