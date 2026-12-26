import { useState } from "react";
import {
  Armchair,
  ArrowLeft,
  Plus,
  Minus,
  ShoppingBag,
  Store,
  Users,
  Trash2,
} from "lucide-react";
import {
  getProvinceName,
  getCantonName,
  getDistrictName,
} from "@juniorov/cr-locations";
import { categories, createOrder, free, money, type Address } from "./model";
import {
  Arrow,
  Dialog,
  Empty,
  Heading,
  Photo,
  SearchBox,
  tableName,
  useSession,
} from "./shared";

export const address = (a: Address) =>
  [
    getProvinceName(a.province),
    getCantonName(a.province, a.canton),
    getDistrictName(a.province, a.canton, a.district),
  ].join(", ");
export function Restaurants() {
  const { data, choose, go } = useSession();
  return (
    <>
      <Heading title="Elige un restaurante" />
      <div className="tiles">
        {data.sites.map((s) => {
          const count = s.tables.filter(
            (t) => !t.reserved && free(data.orders, s.id, t.number),
          ).length;
          return (
            <button
              key={s.id}
              className="panel venue"
              onClick={() => {
                choose(s.id);
                go("Nuevo pedido");
              }}
            >
              <div className="spread">
                <Store />
                <Arrow />
              </div>
              <h2 className="mt-3 mb-1">{s.name}</h2>
              <small>{address(s)}</small>
              <b>
                {count ? count + " mesas disponibles" : "Sin mesas disponibles"}
              </b>
            </button>
          );
        })}
      </div>
      {!data.sites.length && <Empty>No hay restaurantes disponibles.</Empty>}
    </>
  );
}
function Counter({
  qty,
  change,
  name,
  min = 0,
}: {
  qty: number;
  change: (n: number) => void;
  name: string;
  min?: number;
}) {
  return (
    <div className="line counter">
      <button
        aria-label={"Reducir " + name}
        disabled={qty <= min}
        onClick={() => change(qty - 1)}
      >
        {qty === 1 && !min ? <Trash2 /> : <Minus />}
      </button>
      {qty}
      <button
        aria-label={"Aumentar " + name}
        disabled={qty >= 99}
        onClick={() => change(qty + 1)}
      >
        <Plus />
      </button>
    </div>
  );
}
export function Purchase({
  initial = 0,
  initialGuests = 1,
}: {
  initial?: number;
  initialGuests?: number;
}) {
  const { data, site, user, go, update, notify } = useSession();
  const [guests, party] = useState(initialGuests),
    [table, seat] = useState(initial),
    [cart, set] = useState<Record<number, number>>({}),
    [checkout, review] = useState(false),
    [category, pick] = useState("Todo"),
    [query, search] = useState("");
  const client = user.role === "Cliente";
  const tables = site.tables.filter(
    (t) =>
      !t.reserved &&
      t.capacity >= guests &&
      free(data.orders, site.id, t.number),
  );
  const options = site.menu.map((m) => ({
    ...m,
    ...data.dishes.find((d) => d.id === m.dish)!,
  }));
  const chosen = options.filter((d) => cart[d.id]);
  const sum = chosen.reduce((s, d) => s + d.price * cart[d.id], 0);
  const count = chosen.reduce((s, d) => s + cart[d.id], 0);
  const shown = options.filter(
    (d) =>
      (category === "Todo" || d.categories.includes(category)) &&
      d.name.toLowerCase().includes(query.toLowerCase()),
  );
  const change = (id: number, n: number) => set({ ...cart, [id]: n });
  function submit() {
    try {
      const order = createOrder(data, site, table, guests, user.id, cart);
      update((d) => d.orders.push(order));
      go(client ? "Mis pedidos" : "Pedidos");
      notify(
        "Pedido #" +
          order.id +
          (navigator.onLine
            ? " confirmado y enviado a cocina"
            : " guardado en este dispositivo"),
      );
    } catch (e) {
      review(false);
      seat(0);
      notify((e as Error).message);
    }
  }
  return (
    <>
      <button
        className="line back"
        onClick={() =>
          table ? seat(0) : go(client ? "Restaurantes" : "Pedidos")
        }
      >
        <ArrowLeft size={17} />
        {table ? "Cambiar mesa" : "Volver"}
      </button>
      <Heading title={site.name}>
        {table > 0 && (
          <span className="line">
            <Armchair size={18} />
            {tableName(table)} · {guests} <Users size={17} />
          </span>
        )}
      </Heading>
      {!table ? (
        <>
          <div className="panel spread mb-4">
            <b>Comensales</b>
            <Counter min={1} qty={guests} name="comensales" change={party} />
          </div>
          <h2 className="mb-3">Mesas disponibles</h2>
          <div className="tiles seats">
            {tables.map((t) => (
              <button
                className="panel"
                key={t.number}
                onClick={() => {
                  seat(t.number);
                  window.scrollTo(0, 0);
                }}
              >
                <Armchair />
                <h2 className="my-2">{tableName(t.number)}</h2>
                <span>Hasta {t.capacity} personas</span>
                <small>{t.period}</small>
              </button>
            ))}
          </div>
          {!tables.length && (
            <Empty>No hay mesas disponibles para este grupo.</Empty>
          )}
        </>
      ) : (
        <>
          <div className="toolbar">
            <div className="tabs">
              {[
                "Todo",
                ...categories.filter((c) =>
                  options.some((d) => d.categories.includes(c)),
                ),
              ].map((c) => (
                <button
                  key={c}
                  aria-pressed={c === category}
                  onClick={() => pick(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <SearchBox
              value={query}
              onChange={search}
              placeholder="Buscar plato"
            />
          </div>
          <div className="tiles dishes">
            {shown.map((d) => (
              <article className="panel food" key={d.id}>
                <Photo photo={d.photo} />
                <div>
                  <h2>{d.name}</h2>
                  <small>
                    {d.minutes} min · {d.kcal} kcal
                  </small>
                  <p>{d.description}</p>
                  <div className="spread mt-auto">
                    <b>{money(d.price)}</b>
                    {cart[d.id] ? (
                      <Counter
                        name={d.name}
                        qty={cart[d.id]}
                        change={(n) => change(d.id, n)}
                      />
                    ) : (
                      <button
                        className="primary"
                        aria-label={"Agregar " + d.name}
                        onClick={() => change(d.id, 1)}
                      >
                        <Plus size={19} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!shown.length && <Empty>No se encontraron platos.</Empty>}
          {count > 0 && (
            <button className="primary cart" onClick={() => review(true)}>
              <ShoppingBag size={20} />
              Ver carrito ({count}) · {money(sum)}
            </button>
          )}
          {checkout && (
            <Dialog title="Revisa tu pedido" close={() => review(false)}>
              <p>
                {tableName(table)} · {site.name}
              </p>
              {chosen.map((d) => (
                <div className="line mb-3" key={d.id}>
                  <Photo photo={d.photo} />
                  <div className="flex-grow-1">
                    {d.name}
                    <small>{money(d.price * cart[d.id])}</small>
                  </div>
                  <Counter
                    name={d.name}
                    qty={cart[d.id]}
                    change={(n) => {
                      change(d.id, n);
                      if (count === 1 && !n) review(false);
                    }}
                  />
                </div>
              ))}
              <div className="spread ruled">
                <b>Total</b>
                <h2>{money(sum)}</h2>
              </div>
              <button
                className="primary w-100"
                disabled={!count}
                onClick={submit}
              >
                Confirmar pedido
              </button>
            </Dialog>
          )}
        </>
      )}
    </>
  );
}
