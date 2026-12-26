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
} from "lucide-react";
import {
  active,
  balance,
  clock,
  money,
  paid,
  stateOf,
  total,
  type Table,
  type Order,
} from "./model";
import {
  Dialog,
  Empty,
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
  const { site, data } = useSession();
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
  const tables = site.tables
    .filter((t) => Number(t.number > 12) === zone)
    .sort((a, b) => a.number - b.number);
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
  return (
    <div className={"floor" + (focus ? " focus-map" : "")}>
      <section className="room">
        <div className="room-heading">
          <h1>Plano de mesas</h1>
          <SearchBox value={query} onChange={search} />
        </div>
        <div className="room-tools">
          <div className="zones">
            {["Salón principal", "Terraza"].map((s, i) => (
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
              </button>
            ))}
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
                {s}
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
                const selected = t.number === table?.number;
                return (
                  <div key={t.number} className="position">
                    <button
                      className={
                        "desk state-" +
                        state +
                        (t.capacity <= 2 ? " round-table" : "")
                      }
                      aria-pressed={selected}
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
                      <span className="desk-title">{tableName(t.number)}</span>
                      <span className="desk-guests">
                        <Users />
                        {o?.guests ?? t.capacity} <span>·</span>{" "}
                        {o
                          ? paid(o)
                            ? "Pagada"
                            : money(balance(o))
                          : states[state]}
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
              const count = tables.filter(
                (t) => seatStatus(t, orders.get(t.number)) === k + 1,
              ).length;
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
            <b>{table.reserved ? "Reservada" : "Libre"}</b>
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
          <Armchair size={44} />
          <h2>{table.reserved ? "Mesa reservada" : "Mesa disponible"}</h2>
          {!table.reserved && (
            <>
              <span>Comensales</span>
              <div className="line">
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
          <div className="account-owner">
            <UserRound />
            <span>
              {customer
                ? customer.name + " " + customer.last
                : "Consumidor final"}
            </span>
            <span>{clock(o.created)}</span>
          </div>
          <div className="line-label">
            Comanda <b>{o.items.reduce((s, i) => s + i.qty, 0)}</b>
          </div>
          <div className="account-lines">
            {o.items.map((item) => (
              <div className="account-line" key={item.dish}>
                <Photo photo={item.photo} />
                <div>
                  <b>{item.name}</b>
                  <small>
                    {item.qty} × {money(item.price)}
                    {item.billed > 0 ? " · " + item.billed + " pag." : ""}
                  </small>
                </div>
                <b>{money(item.qty * item.price)}</b>
              </div>
            ))}
          </div>
          <div className="server-info">
            <ChefHat size={18} />
            {chef ? chef.name + " " + chef.last : "Sin asignar"}
            <button onClick={() => set("detail")}>
              Ver pedido <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="order-bottom">
            {balance(o) !== total(o.items) && (
              <div className="spread">
                <small>Pagado de {money(total(o.items))}</small>
                {money(total(o.items) - balance(o))}
              </div>
            )}
            <div className="spread grand">
              <span>Total pendiente</span>
              <b>{money(balance(o))}</b>
            </div>
            {status === "Listo" && (
              <button
                className="ghost w-100"
                onClick={() => {
                  update((d) => {
                    d.orders.find((v) => v.id === o.id)!.delivered = Date.now();
                  });
                  notify("Pedido entregado");
                }}
              >
                <CheckCheck size={18} />
                Marcar entregado
              </button>
            )}
            {paid(o) ? (
              <small>Cuenta pagada. Falta entregar el pedido.</small>
            ) : (
              <div className="cash-actions">
                <button className="ghost" onClick={() => set("split")}>
                  <Split size={18} />
                  Dividir
                </button>
                <button className="primary" onClick={() => set("pay")}>
                  <ReceiptText size={19} />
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
