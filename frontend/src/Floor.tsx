import { useState, useRef } from "react";
import {
  Users,
  Armchair,
  Clock3,
  Plus,
  Minus,
  ReceiptText,
  Split,
  CheckCheck,
  Maximize2,
  Minimize2,
  CalendarCheck2,
  LayoutGrid,
  Trees,
  ChefHat,
  ArrowUpRight,
  UserRound,
  ShoppingBag,
} from "lucide-react";
import {
  active,
  balance,
  clock,
  formatTimer,
  money,
  orderCountdown,
  paid,
  stateOf,
  total,
  type Table,
  type Order,
} from "./model";
import {
  Dialog,
  Empty,
  OrderTimer,
  Photo,
  SearchBox,
  Status,
  tableName,
  useSession,
} from "./shared";
import { Checkout } from "./Checkout";
import { Detail } from "./Orders";

const labels = ["Todas", "Libres", "Ocupadas", "Reservadas"];
const states = ["", "Libre", "Ocupada", "Reservada"];
function seatStatus(t: Table, o?: Order) {
  return o ? 2 : t.reserved ? 3 : 1;
}
export function Floor() {
  const { site, data, now } = useSession();
  const [zone, changeZone] = useState(0),
    [filter, setFilter] = useState(0),
    [query, search] = useState("");
  const [zoom, scale] = useState(1),
    [focus, expand] = useState(false);
  const [selected, select] = useState(4),
    [show, open] = useState(false);
  const orders = new Map(
    data.orders
      .filter((o) => o.site === site.id && active(o))
      .map((o) => [o.table, o]),
  );
  const zoneTables = (z: number) =>
    site.tables
      .filter((t) => Number(t.number > 12) === z)
      .sort((a, b) => a.number - b.number);
  const tables = zoneTables(zone);
  const matches = (t: Table) => {
    const o = orders.get(t.number);
    return (
      (!filter || seatStatus(t, o) === filter) &&
      (tableName(t.number) + " #" + (o?.id ?? ""))
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    );
  };
  const results = tables.filter(matches);
  const table =
    results.find((t) => t.number === selected) ??
    results.find((t) => orders.has(t.number)) ??
    results[0];
  const current = table && orders.get(table.number);
  const panel = table && (
    <Ticket
      key={table.number + "-" + current?.id}
      table={table}
      order={current}
    />
  );
  const map = useRef<HTMLDivElement>(null);
  function reset() {
    scale(1);
    map.current?.scrollTo(0, 0);
  }
  const counts = [
    tables.length,
    ...labels
      .slice(1)
      .map(
        (_, k) =>
          tables.filter((t) => seatStatus(t, orders.get(t.number)) === k + 1)
            .length,
      ),
  ];
  return (
    <div className={"floor" + (focus ? " focus-map" : "")}>
      <section className="room">
        <div className="room-heading">
          <div>
            <h1>Plano de mesas</h1>
            <small className="room-sub">
              {site.name} · Control de salón y comandas en vivo
            </small>
          </div>
          <SearchBox value={query} onChange={search} />
        </div>
        <div className="room-tools">
          <div className="zones">
            {["Salón principal", "Terraza"].map((s, i) => {
              const occupied = zoneTables(i).filter((t) =>
                orders.has(t.number),
              ).length;
              return (
                <button
                  key={s}
                  aria-pressed={zone === i}
                  onClick={() => {
                    changeZone(i);
                    setFilter(0);
                    search("");
                    reset();
                  }}
                >
                  {i ? <Trees /> : <LayoutGrid />}
                  {s}
                  {occupied > 0 && (
                    <span className="zone-badge" aria-hidden="true">
                      {occupied}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="room-filters">
            {labels.map((s, i) => (
              <button
                key={s}
                aria-pressed={filter === i}
                onClick={() => {
                  setFilter(i);
                  reset();
                }}
              >
                {i > 0 && (
                  <i
                    className={"filter-dot state-" + i}
                    aria-hidden="true"
                  />
                )}
                {s}
                <span className="filter-count" aria-hidden="true">
                  {counts[i]}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="blueprint" ref={map}>
          {!results.length ? (
            <Empty>
              {tables.length
                ? "No hay mesas con ese filtro."
                : "No hay mesas en esta zona."}
            </Empty>
          ) : (
            <div
              className="plan"
              style={{
                width: zoom * 100 + "%",
                minHeight: zoom * 100 + "%",
                fontSize: zoom + "em",
              }}
            >
              {results.map((t) => {
                const o = orders.get(t.number),
                  state = seatStatus(t, o);
                const isSelected = t.number === table?.number;
                const itemCount =
                  o?.items.reduce((sum, i) => sum + i.qty, 0) ?? 0;
                const cd = o && orderCountdown(o, now);
                return (
                  <div key={t.number} className="position">
                    <button
                      className={
                        "desk state-" +
                        state +
                        (t.capacity <= 2 ? " round-table" : "")
                      }
                      aria-pressed={isSelected}
                      aria-label={tableName(t.number) + " · " + states[state]}
                      onClick={() => {
                        select(t.number);
                        expand(false);
                        open(window.matchMedia("(max-width: 850px)").matches);
                      }}
                    >
                      <span className="chair-set" aria-hidden>
                        {Array.from(
                          { length: Math.min(10, t.capacity) },
                          (_, k) => (
                            <i key={k} />
                          ),
                        )}
                      </span>
                      <span className="desk-top">
                        <span className="desk-chip">
                          {o ? "#" + o.id : "Cap. " + t.capacity}
                        </span>
                        {cd ? (
                          <span
                            className="desk-timer"
                            data-timer={cd.state}
                            aria-hidden="true"
                          >
                            {cd.state === "delivered"
                              ? "List."
                              : cd.state === "ready"
                                ? "Lista"
                                : cd.state === "overdue"
                                  ? "+" + formatTimer(cd.overdueMs)
                                  : formatTimer(cd.remainingMs)}
                          </span>
                        ) : (
                          <i className="desk-dot" aria-hidden />
                        )}
                      </span>
                      <span className="desk-title">{tableName(t.number)}</span>
                      <span className="desk-pills">
                        <span className="desk-pill">
                          <Users />
                          {o?.guests ?? t.capacity}
                        </span>
                        {o && (
                          <span className="desk-pill">
                            <ShoppingBag />
                            {itemCount}
                          </span>
                        )}
                        <span
                          className={
                            "desk-pill " +
                            (o
                              ? paid(o)
                                ? "pill-paid"
                                : "pill-amount"
                              : "pill-state")
                          }
                        >
                          {o
                            ? paid(o)
                              ? "Pagada"
                              : money(balance(o))
                            : states[state]}
                        </span>
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="map-footer">
          <div className="map-key">
            {labels.slice(1).map((name, k) => {
              const count = counts[k + 1];
              return (
                <span className={"state-" + (k + 1)} key={name}>
                  <i />
                  {count} {(count === 1 ? states[k + 1] : name).toLowerCase()}
                </span>
              );
            })}
          </div>
          <div className="zoom">
            <button
              aria-label="Alejar"
              disabled={zoom <= 0.8}
              onClick={() => scale(Math.max(0.8, zoom - 0.2))}
            >
              <Minus />
            </button>
            <button aria-label="Restablecer escala" onClick={reset}>
              {Math.round(zoom * 100)}%
            </button>
            <button
              aria-label="Acercar"
              disabled={zoom >= 1.99}
              onClick={() => scale(Math.min(2, zoom + 0.2))}
            >
              <Plus />
            </button>
            <button
              className="full-plan"
              aria-label={focus ? "Reducir plano" : "Ampliar plano"}
              onClick={() => {
                expand(!focus);
                reset();
              }}
            >
              {focus ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
        </div>
      </section>
      {!focus && (
        <div className="rail">
          {panel ?? <Empty>Selecciona una mesa para ver su comanda.</Empty>}
        </div>
      )}
      {show && table && (
        <Dialog
          title="Comanda"
          variant="ticket-dialog"
          close={() => open(false)}
        >
          {panel}
        </Dialog>
      )}
    </div>
  );
}

function Ticket({ table, order: o }: { table: Table; order?: Order }) {
  const { site, data, update, go, notify, now } = useSession();
  const [modal, set] = useState(""),
    [guests, party] = useState(1);
  const customer = data.users.find(
    (u) => u.id === o?.user && u.role === "Cliente",
  );
  const chef = data.users.find((u) => u.id === o?.chef);
  const close = () => set("");
  const status = o && stateOf(o);
  const totalQty = o ? o.items.reduce((s, i) => s + i.qty, 0) : 0;
  function reserve() {
    update((d) => {
      const t = d.sites
        .find((s) => s.id === site.id)!
        .tables.find((t) => t.number === table.number)!;
      t.reserved = !t.reserved;
    });
    notify(table.reserved ? "Reserva liberada" : "Mesa reservada");
  }
  return (
    <section className="order-side">
      <div className="ticket-head">
        <div className="spread">
          <h2>{tableName(table.number)}</h2>
          {o ? (
            <Status o={o} />
          ) : (
            <span
              className={
                "status " + (table.reserved ? "badge-reserved" : "badge-free")
              }
            >
              {table.reserved ? "Reservada" : "Libre"}
            </span>
          )}
        </div>
        <div className="line">
          {o && (
            <>
              <button onClick={() => set("detail")}>
                #{o.id} <ArrowUpRight size={14} />
              </button>
              <i />
            </>
          )}
          <Users />
          {o?.guests ?? table.capacity}{" "}
          {(o?.guests ?? table.capacity) === 1 ? "persona" : "personas"} <i />
          <Clock3 />
          {o
            ? Math.max(0, Math.floor((now - o.created) / 60000)) + " min"
            : table.period}
        </div>
      </div>
      {!o ? (
        <div className="vacant">
          <div className="vacant-icon">
            <Armchair size={38} />
          </div>
          <h2>{table.reserved ? "Mesa reservada" : "Mesa disponible"}</h2>
          <small>
            {table.reserved
              ? "Libera la reserva cuando el grupo se retire o cancele."
              : "Selecciona la cantidad de comensales para abrir comanda."}
          </small>
          {!table.reserved && (
            <>
              <span className="vacant-label">Comensales</span>
              <div className="line guest-stepper">
                <button
                  className="ghost"
                  aria-label="Menos personas"
                  disabled={guests <= 1}
                  onClick={() => party(guests - 1)}
                >
                  <Minus />
                </button>
                <b>{guests}</b>
                <button
                  className="ghost"
                  aria-label="Más personas"
                  disabled={guests >= table.capacity}
                  onClick={() => party(guests + 1)}
                >
                  <Plus />
                </button>
              </div>
              <button
                className="primary w-100"
                onClick={() => go("Mesa " + table.number + " " + guests)}
              >
                <Plus />
                Nuevo pedido
              </button>
            </>
          )}
          <button className="ghost w-100" onClick={reserve}>
            <CalendarCheck2 size={17} />
            {table.reserved ? "Liberar reserva" : "Reservar mesa"}
          </button>
        </div>
      ) : (
        <>
          <OrderTimer o={o} />
          <div className="account-owner">
            <div className="owner-avatar">
              <UserRound size={17} />
            </div>
            <div className="owner-meta">
              <strong>
                {customer
                  ? customer.name + " " + customer.last
                  : "Consumidor final"}
              </strong>
              <small>{customer ? customer.phone : "Cliente de salón"}</small>
            </div>
            <span className="owner-time">{clock(o.created)}</span>
          </div>
          <div className="comanda-head">
            <span>Cant.</span>
            <span>
              Producto <b>{totalQty}</b>
            </span>
            <span className="text-end">Total</span>
          </div>
          <div className="account-lines">
            {o.items.map((item) => (
              <div className="account-line" key={item.dish}>
                <span className="line-qty">{item.qty}</span>
                <Photo photo={item.photo} />
                <div className="line-body">
                  <b>{item.name}</b>
                  <small>
                    {money(item.price)} c/u
                    {item.billed > 0 && (
                      <em className="billed-chip">{item.billed} pag.</em>
                    )}
                  </small>
                </div>
                <b className="line-sum">{money(item.qty * item.price)}</b>
              </div>
            ))}
          </div>
          <div className="server-info">
            <ChefHat size={16} />
            <span>
              {chef ? chef.name + " " + chef.last : "Sin asignar"}
            </span>
            <button onClick={() => set("detail")}>
              Ver pedido <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="order-bottom">
            {balance(o) !== total(o.items) && (
              <div className="spread paid-bar">
                <small>Pagado de {money(total(o.items))}</small>
                <span>{money(total(o.items) - balance(o))}</span>
              </div>
            )}
            <div className="spread grand">
              <span>Total pendiente</span>
              <b>{money(balance(o))}</b>
            </div>
            {status === "Listo" && (
              <button
                className="ghost deliver-btn w-100"
                onClick={() => {
                  update((d) => {
                    d.orders.find((v) => v.id === o.id)!.delivered = Date.now();
                  });
                  notify("Pedido entregado");
                }}
              >
                <CheckCheck size={17} />
                Marcar entregado
              </button>
            )}
            {paid(o) ? (
              <small className="paid-note">
                Cuenta pagada. Falta entregar el pedido.
              </small>
            ) : (
              <div className="cash-actions">
                <button className="ghost" onClick={() => set("split")}>
                  <Split size={17} />
                  Dividir
                </button>
                <button className="primary" onClick={() => set("pay")}>
                  <ReceiptText size={18} />
                  Cobrar
                </button>
              </div>
            )}
          </div>
          {modal === "detail" && <Detail o={o} close={close} />}
          {(modal === "split" || modal === "pay") && !paid(o) && (
            <Checkout
              key={o.items.map((i) => i.billed).join()}
              o={o}
              close={close}
              direct={modal === "pay"}
            />
          )}
        </>
      )}
    </section>
  );
}
