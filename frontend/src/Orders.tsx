import { Checkout } from "./Checkout";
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
} from "lucide-react";
import {
  active,
  clock,
  clockSeconds,
  formatTimer,
  money,
  paid,
  pad,
  remaining,
  sinceLabel,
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
  OrderTimer,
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
      <div className="card-timer">
        <OrderTimer o={o} />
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
export function Detail({ o, close }: { o: Order; close: () => void }) {
  const { data, update, notify, now } = useSession();
  const [invoice, show] = useState(false);
  const chef = data.users.find((u) => u.id === o.chef);
  return invoice ? (
    <Checkout key={o.items.map((i) => i.billed).join()} o={o} close={close} />
  ) : (
    <Dialog title={tableName(o.table) + " · #" + o.id} close={close}>
      <div className="spread mb-2">
        <Status o={o} />
        <small>
          {clock(o.created)} · {o.guests} comensales
        </small>
      </div>
      <div className="mb-3">
        <OrderTimer o={o} />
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
                ? "Completado"
                : remaining(o, i, now)
                  ? "Sale en " +
                    formatTimer(remaining(o, i, now)) +
                    " · Est. " +
                    clock(o.created + i.minutes * 60000)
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
export function Billing() {
  const { site, data, now } = useSession();
  const [selectedId, set] = useState<number>(),
    [receipt, show] = useState<Invoice>();
  const due = data.orders.filter((o) => o.site === site.id && !paid(o)),
    history = data.bills.filter((b) => b.site === site.id);
  const selected = due.find((o) => o.id === selectedId);
  return (
    <>
      <Heading title="Facturación">
        <span className="billing-live-chip">
          <i className="live-dot" aria-hidden="true" />
          {clockSeconds(now)}
        </span>
      </Heading>
      <h2>Por cobrar</h2>
      <div className="tiles my-3">
        {due.map((o) => (
          <button
            className="panel billing-card"
            key={o.id}
            onClick={() => set(o.id)}
          >
            <div className="spread w-100">
              <b>
                {tableName(o.table)} · #{o.id}
              </b>
              <OrderTimer o={o} compact />
            </div>
            <div className="spread w-100 mt-2">
              <small className="billing-wait">
                En caja: {formatTimer(Math.max(0, now - (o.delivered ?? o.created)))}
              </small>
              <span className="line">
                <strong>
                  {money(
                    o.items.reduce(
                      (s, i) => s + i.price * (i.qty - i.billed),
                      0,
                    ),
                  )}
                </strong>
                <Arrow />
              </span>
            </div>
          </button>
        ))}
      </div>
      {!due.length && <Empty>Sin cuentas pendientes</Empty>}
      <h2 className="my-3">Facturas emitidas</h2>
      {history.map((i) => (
        <button
          className="panel billing-history-row w-100 mb-2"
          key={i.number}
          onClick={() => show(i)}
        >
          <div className="billing-history-main">
            <b>
              N.º {pad(i.number)} · Pedido #{i.order}
            </b>
            <small>
              Emitida {clockSeconds(i.created)} · {sinceLabel(i.created, now)}
              {i.durationMs !== undefined && (
                <em className="duration-chip">
                  Cobro {formatTimer(i.durationMs)}
                </em>
              )}
            </small>
          </div>
          <span className="line">
            <b>{money(total(i.items))}</b>
            <Arrow />
          </span>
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
          <p>
            Emitida: {new Date(receipt.created).toLocaleDateString("es-CR")} ·{" "}
            {clockSeconds(receipt.created)}
          </p>
          {receipt.durationMs !== undefined && (
            <p className="spread">
              Tiempo de facturación <b>{formatTimer(receipt.durationMs)}</b>
            </p>
          )}
          {receipt.items.map((i) => (
            <p className="spread" key={i.dish}>
              {i.qty} × {i.name}
              <b>{money(i.price * i.qty)}</b>
            </p>
          ))}
          <h2 className="ruled">Total {money(total(receipt.items))}</h2>
          {receipt.payment && (
            <>
              <p className="spread">
                Método <b>{receipt.payment.method}</b>
              </p>
              {receipt.payment.reference && (
                <p>Referencia · {receipt.payment.reference}</p>
              )}
              <p className="spread">
                Recibido <b>{money(receipt.payment.received)}</b>
              </p>
              <p className="spread">
                Cambio <b>{money(receipt.payment.change)}</b>
              </p>
            </>
          )}
          <small>Simulación académica sin validez fiscal</small>
        </Dialog>
      )}
    </>
  );
}
