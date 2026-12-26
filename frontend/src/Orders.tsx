import { useState } from "react";
import {
  Clock3,
  Users,
  LayoutGrid,
  List,
  Plus,
  ReceiptText,
  CheckCheck,
  ChefHat,
  Armchair,
} from "lucide-react";
import {
  active,
  bill,
  clock,
  money,
  paid,
  pad,
  remaining,
  stateOf,
  total,
  type Order,
  type Invoice,
} from "./model";
import {
  Arrow,
  Dialog,
  Empty,
  Heading,
  Photo,
  SearchBox,
  Status,
  tableName,
  useSession,
} from "./shared";
const filters = ["Todos", "Pendiente", "En preparación", "Listo", "Entregado"];
export function Orders() {
  const { site, data, go } = useSession();
  const [filter, set] = useState("Todos"),
    [query, search] = useState(""),
    [list, view] = useState(false),
    [open, select] = useState(0);
  const orders = data.orders
    .filter((o) => o.site === site.id && active(o))
    .sort((a, b) => a.created - b.created);
  const shown = orders.filter(
    (o) =>
      (filter === "Todos" || stateOf(o) === filter) &&
      (tableName(o.table) + " #" + o.id)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const current = orders.find((o) => o.id === open);
  return (
    <>
      <Heading title="Pedidos activos">
        <button className="primary" onClick={() => go("Nuevo pedido")}>
          <Plus size={20} />
          Nuevo pedido
        </button>
      </Heading>
      <div className="toolbar">
        <div className="tabs">
          {filters.map((f, i) => {
            const n = orders.filter((o) => !i || stateOf(o) === f).length;
            return (
              (i !== 4 || n > 0 || filter === f) && (
                <button
                  key={f}
                  aria-pressed={filter === f}
                  onClick={() => set(f)}
                >
                  {
                    [
                      "Todos",
                      "Pendientes",
                      "En preparación",
                      "Listos",
                      "Entregados",
                    ][i]
                  }
                  <b>{n}</b>
                </button>
              )
            );
          })}
        </div>
        <div className="line">
          <SearchBox value={query} onChange={search} />
          <div className="switcher">
            <button
              aria-label="Cuadrícula"
              aria-pressed={!list}
              onClick={() => view(false)}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              aria-label="Lista"
              aria-pressed={list}
              onClick={() => view(true)}
            >
              <List size={20} />
            </button>
          </div>
        </div>
      </div>
      {!shown.length && <Empty>No hay pedidos que coincidan.</Empty>}
      <div className={list ? "order-list" : "tiles"}>
        {shown.map((o) => (
          <Card key={o.id} o={o} open={() => select(o.id)} />
        ))}
      </div>
      {current && <Detail o={current} close={() => select(0)} />}
    </>
  );
}
function Card({ o, open }: { o: Order; open: () => void }) {
  const { now } = useSession();
  return (
    <article className="panel ticket">
      <div className="spread">
        <h2>{tableName(o.table)}</h2>
        <Status o={o} />
      </div>
      <div className="meta">
        <span>#{o.id}</span>
        <span>
          <Users />
          {o.guests}
        </span>
        <span>
          <Clock3 />
          {Math.max(0, Math.floor((now - o.created) / 60000))} min
        </span>
      </div>
      <div className="products">
        {o.items.slice(0, 3).map((i) => (
          <div className="product" key={i.dish}>
            <Photo photo={i.photo} />
            <b>{i.qty}×</b>
            <span>{i.name}</span>
            <span>{money(i.price * i.qty)}</span>
          </div>
        ))}
        {o.items.length > 3 && <small>+ {o.items.length - 3} más</small>}
      </div>
      <footer className="spread">
        <div>
          <small>Total</small>
          <strong>{money(total(o.items))}</strong>
        </div>
        <button className="detail" onClick={open}>
          Ver pedido
          <Arrow />
        </button>
      </footer>
    </article>
  );
}
function Detail({ o, close }: { o: Order; close: () => void }) {
  const { data, update, notify, now } = useSession();
  const [invoice, show] = useState(false);
  const chef = data.users.find((u) => u.id === o.chef);
  return invoice ? (
    <Checkout key={o.items.map((i) => i.billed).join()} o={o} close={close} />
  ) : (
    <Dialog title={tableName(o.table) + " · #" + o.id} close={close}>
      <div className="spread mb-3">
        <Status o={o} />
        <small>
          {clock(o.created)} · {o.guests} comensales
        </small>
      </div>
      <p className="line">
        <ChefHat size={18} />
        {chef?.name ?? "Sin asignar"} {chef?.last}
      </p>
      {o.items.map((i) => (
        <div className="product py-2" key={i.dish}>
          <Photo photo={i.photo} />
          <div>
            {i.qty} × {i.name}
            <small>
              {i.done
                ? "Listo"
                : remaining(o, i, now)
                  ? "Estimado para las " + clock(o.created + i.minutes * 60000)
                  : "Falta confirmación del chef"}{" "}
              · {i.billed} facturados
            </small>
          </div>
          <span>{money(i.qty * i.price)}</span>
        </div>
      ))}
      <div className="spread ruled">
        <b>Total</b>
        <h2>{money(total(o.items))}</h2>
      </div>
      <div className="d-grid gap-2">
        {stateOf(o) === "Listo" && (
          <button
            className="primary"
            onClick={() => {
              update((d) => {
                d.orders.find((v) => v.id === o.id)!.delivered = Date.now();
              });
              close();
              notify("Pedido entregado");
            }}
          >
            <CheckCheck />
            Marcar entregado
          </button>
        )}
        {paid(o) ? (
          <p>Cuenta facturada</p>
        ) : (
          <button className="ghost" onClick={() => show(true)}>
            <ReceiptText size={18} />
            Facturar o dividir cuenta
          </button>
        )}
      </div>
    </Dialog>
  );
}
function Checkout({ o, close }: { o: Order; close: () => void }) {
  const { update, notify } = useSession();
  const [amounts, set] = useState(o.items.map((i) => i.qty - i.billed));
  const sum = total(o.items.map((i, k) => ({ ...i, qty: amounts[k] })));
  return (
    <Dialog title={"Facturar · #" + o.id} close={close}>
      <p>Elige las unidades que incluirá esta factura.</p>
      {o.items.map(
        (i, k) =>
          i.qty > i.billed && (
            <label className="spread py-2" key={k}>
              <span>
                {i.name}
                <small>{money(i.price)} por unidad</small>
              </span>
              <select
                aria-label={i.name}
                value={amounts[k]}
                onChange={(e) =>
                  set(amounts.map((n, j) => (j === k ? +e.target.value : n)))
                }
              >
                {Array.from({ length: i.qty - i.billed + 1 }, (_, n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          ),
      )}
      <button
        className="primary w-100 mt-4"
        disabled={!sum}
        onClick={() => {
          update((d) => {
            bill(d, o.id, amounts);
          });
          close();
          notify("Factura guardada en Facturación");
        }}
      >
        Generar factura · {money(sum)}
      </button>
    </Dialog>
  );
}
export function Billing() {
  const { site, data } = useSession();
  const [selectedId, set] = useState<number>(),
    [receipt, show] = useState<Invoice>();
  const due = data.orders.filter((o) => o.site === site.id && !paid(o)),
    history = data.bills.filter((b) => b.site === site.id);
  const selected = due.find((o) => o.id === selectedId);
  return (
    <>
      <Heading title="Facturación" />
      <h2>Por cobrar</h2>
      <div className="tiles my-3">
        {due.map((o) => (
          <button className="panel spread" key={o.id} onClick={() => set(o.id)}>
            <b>
              {tableName(o.table)} · #{o.id}
            </b>
            {money(
              o.items.reduce((s, i) => s + i.price * (i.qty - i.billed), 0),
            )}
            <Arrow />
          </button>
        ))}
      </div>
      {!due.length && <Empty>Sin cuentas pendientes</Empty>}
      <h2 className="my-3">Facturas emitidas</h2>
      {history.map((i) => (
        <button
          className="panel spread w-100 mb-2"
          key={i.number}
          onClick={() => show(i)}
        >
          N.º {pad(i.number)} · Pedido #{i.order}
          <b>{money(total(i.items))}</b>
          <Arrow />
        </button>
      ))}
      {!history.length && <Empty>Aún no hay facturas.</Empty>}
      {selected && (
        <Checkout
          key={selected.items.map((i) => i.billed).join()}
          o={selected}
          close={() => set(undefined)}
        />
      )}
      {receipt && (
        <Dialog
          title={"Factura N.º " + pad(receipt.number)}
          close={() => show(undefined)}
        >
          <p>
            {site.name} · Pedido #{receipt.order}
          </p>
          <p>{new Date(receipt.created).toLocaleString("es-CR")}</p>
          {receipt.items.map((i) => (
            <p className="spread" key={i.dish}>
              {i.qty} × {i.name}
              <b>{money(i.price * i.qty)}</b>
            </p>
          ))}
          <h2 className="ruled">Total {money(total(receipt.items))}</h2>
          <small>Simulación académica sin validez fiscal</small>
        </Dialog>
      )}
    </>
  );
}
export function Floor() {
  const { site, data, go } = useSession();
  const [order, set] = useState(0);
  const current = data.orders.find((o) => o.id === order && active(o));
  return (
    <>
      <Heading title="Mesas" />
      <div className="tiles">
        {site.tables.map((t) => {
          const o = data.orders.find(
            (o) => o.site === site.id && o.table === t.number && active(o),
          );
          return (
            <button
              className="panel spread"
              key={t.number}
              onClick={() => (o ? set(o.id) : go("Mesa " + t.number))}
            >
              <Armchair />
              <div>
                {tableName(t.number)}
                <small>{t.capacity} personas</small>
              </div>
              {o ? <Status o={o} /> : <b>Disponible</b>}
            </button>
          );
        })}
      </div>
      {current && <Detail o={current} close={() => set(0)} />}
    </>
  );
}
