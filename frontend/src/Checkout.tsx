import { useState, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CreditCard,
  Smartphone,
  Delete,
  ReceiptText,
  Check,
  Wallet,
  CheckCheck,
  Search,
  FileText,
  Mail,
  UserRound,
  CalendarDays,
  Phone,
} from "lucide-react";
import {
  bill,
  clockSeconds,
  formatTimer,
  money,
  total,
  pad,
  type Order,
  type Payment,
  type Item,
} from "./model";
import { Dialog, OrderTimer, Photo, tableName, useSession } from "./shared";

const USD_RATE = 510;
const usd = (crc: number) => "$" + (crc / USD_RATE).toFixed(2);
const breakdown = (gross: number) => {
  const sub = Math.round(gross / 1.13);
  return { sub, tax: gross - sub, gross };
};

type Props = { o: Order; close: () => void; direct?: boolean };
export function Checkout({ o, close, direct = false }: Props) {
  const { data, site, update, notify, now } = useSession();
  const openedAt = useRef(Date.now());
  const billingMs = Math.max(0, now - openedAt.current);
  const tableElapsedMs = Math.max(0, now - o.created);
  const left = o.items.map((i) => i.qty - i.billed);
  const [counts, setCounts] = useState(() => left.map((n) => (direct ? n : 0)));
  const [step, setStep] = useState(direct ? "pay" : "split");
  const [method, choose] = useState<Payment["method"]>("Efectivo");
  const [digits, enter] = useState(""),
    [reference, setRef] = useState("");
  const [docType, setDocType] = useState("Tiquete Electrónico");
  const [sendEmail, setSendEmail] = useState(true);
  const [note, setNote] = useState("");
  const [leftQuery, setLeftQuery] = useState(""),
    [rightQuery, setRightQuery] = useState("");
  const [error, warn] = useState("");
  const processing = useRef(false);
  const subset = (qty: number[]) =>
    o.items.map((i, k) => ({ ...i, qty: qty[k] }));
  const chosen = subset(counts),
    rest = subset(left.map((n, k) => n - counts[k]));
  const due = total(chosen),
    pending = total(rest);
  const cash = method === "Efectivo";
  const received = cash ? Number(digits) : due;
  const change = received - due;
  const customer = data.users.find(
    (u) => u.id === o.user && u.role === "Cliente",
  );
  const recipeOf = (dishId: number) =>
    data.dishes
      .find((d) => d.id === dishId)
      ?.ingredients.slice(0, 4)
      .join(" · ");

  function commit() {
    if (processing.current || change < 0 || due <= 0) return;
    processing.current = true;
    try {
      let number = 0;
      update((d) => {
        const current = d.orders.find((v) => v.id === o.id);
        if (
          !current ||
          current.items.some((i, k) => i.qty - i.billed !== left[k])
        )
          throw Error("El saldo cambió. Vuelve a abrir la cuenta.");
        number = bill(
          d,
          o.id,
          counts,
          {
            method,
            received,
            change,
            reference: cash ? undefined : reference.trim() || undefined,
          },
          Math.max(1000, Date.now() - openedAt.current),
        ).number;
      });
      close();
      notify(
        "Factura N.º " +
          pad(number) +
          " · " +
          money(due) +
          (pending ? " · Saldo " + money(pending) : " · Cuenta pagada"),
      );
    } catch (e) {
      warn((e as Error).message);
      processing.current = false;
      setStep("pay");
    }
  }
  const split = step === "split";
  const confirm = step === "confirm";
  const dialogVariant =
    "checkout " + (split ? "is-split" : confirm ? "is-confirm" : "is-pay");
  const dueParts = breakdown(due);
  const todayLabel = new Date().toLocaleDateString("es-CR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <Dialog
      variant={dialogVariant}
      title={
        split
          ? "Dividir cuenta"
          : step === "pay"
            ? "Facturación y cobro"
            : "Información de pago"
      }
      close={close}
    >
      <div className="payment-sub">
        <span>{site.name}</span>
        <span>·</span>
        <span>{tableName(o.table)}</span>
        <span>·</span>
        <span>Pedido #{o.id}</span>
        <span>·</span>
        <span>
          {o.guests} {o.guests === 1 ? "comensal" : "comensales"}
        </span>
      </div>
      {!confirm && (
        <div className="billing-clock-bar">
          <span className="billing-clock-item">
            <i className="live-dot" aria-hidden="true" />
            Facturando en vivo <b>{formatTimer(billingMs)}</b>
          </span>
          <span className="billing-clock-sep" aria-hidden="true" />
          <span className="billing-clock-item">
            Mesa abierta <b>{formatTimer(tableElapsedMs)}</b>
          </span>
          <OrderTimer o={o} compact />
        </div>
      )}
      {split ? (
        <>
          <div className="transfer">
            {[rest, chosen].map((group, side) => {
              const count = group.reduce((s, i) => s + i.qty, 0);
              const q = (side ? rightQuery : leftQuery).trim().toLowerCase();
              const setQ = side ? setRightQuery : setLeftQuery;
              const sum = total(group);
              const parts = breakdown(sum);
              const visibleItems = group
                .map((item, k) => ({ item, k }))
                .filter(
                  ({ item }) =>
                    item.qty > 0 &&
                    (!q || item.name.toLowerCase().includes(q)),
                );
              return (
                <section
                  className={"cash-card " + (side ? "selected-col" : "")}
                  key={side}
                >
                  <div className="spread">
                    <h3>
                      {side ? "Esta factura" : "Por asignar"} <em>{count}</em>
                    </h3>
                    <button
                      className="col-action"
                      disabled={!count}
                      onClick={() => setCounts(side ? left.map(() => 0) : left)}
                    >
                      {side ? "Devolver todo" : "Pasar todo"}
                    </button>
                  </div>
                  <label className="split-search">
                    <Search size={14} />
                    <input
                      type="search"
                      aria-label={
                        side
                          ? "Filtrar productos en esta factura"
                          : "Filtrar productos por asignar"
                      }
                      placeholder="Buscar producto..."
                      value={side ? rightQuery : leftQuery}
                      onChange={(e) => setQ(e.target.value)}
                    />
                  </label>
                  <div className="split-cols" aria-hidden="true">
                    <span>Producto</span>
                    <span className="text-center">Cant.</span>
                    <span className="text-end">Total</span>
                  </div>
                  <div className="cash-lines">
                    {visibleItems.map(({ item, k }) => (
                      <button
                        key={k}
                        className="transfer-line split-row"
                        aria-label={(side ? "Devolver " : "Pasar ") + item.name}
                        onClick={() =>
                          setCounts(
                            counts.map((n, j) =>
                              k === j ? n + (side ? -1 : 1) : n,
                            ),
                          )
                        }
                      >
                        {side === 1 && (
                          <span className="move-icon" aria-hidden="true">
                            <ArrowLeft size={15} />
                          </span>
                        )}
                        <Overview item={item} recipe={recipeOf(item.dish)} />
                        {!side && (
                          <span className="move-icon" aria-hidden="true">
                            <ArrowRight size={15} />
                          </span>
                        )}
                      </button>
                    ))}
                    {!visibleItems.length && (
                      <div className="cash-empty">
                        <ReceiptText />
                        <span>
                          {!count
                            ? side
                              ? "Elige los productos que quieres cobrar."
                              : "Todos los productos están en la factura."
                            : "No hay coincidencias."}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="split-breakdown">
                    <div className="spread">
                      <span>Subtotal</span>
                      <span>{money(parts.sub)}</span>
                    </div>
                    <div className="spread">
                      <span>IVA (13% incl.)</span>
                      <span>{money(parts.tax)}</span>
                    </div>
                    <div className="spread cash-total">
                      <span>{side ? "Total a cobrar" : "Saldo pendiente"}</span>
                      <b>{money(sum)}</b>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
          <div className="payment-actions">
            <button className="ghost" onClick={close}>
              Cancelar
            </button>
            <button
              className="primary"
              disabled={!due}
              onClick={() => setStep("pay")}
            >
              Continuar al cobro <ArrowRight />
            </button>
          </div>
        </>
      ) : step === "pay" ? (
        <>
          <div className="pay-grid">
            {/* Column 1: Documento Electrónico & Notas */}
            <section className="cash-card doc-card">
              <div className="card-kicker">
                <FileText size={15} />
                <h3>Documento electrónico</h3>
              </div>
              <label className="doc-field">
                Tipo de documento
                <div className="doc-input-wrap">
                  <span className="doc-badge">MH</span>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                  >
                    <option>Tiquete Electrónico</option>
                    <option>Factura Electrónica</option>
                  </select>
                </div>
              </label>
              <div className="doc-field">
                <span className="field-lbl">Actividad económica</span>
                <div className="doc-static">
                  <span className="doc-badge muted">MH</span>
                  <span>552004 · Servicio de restaurante</span>
                </div>
              </div>
              <div className="doc-field">
                <span className="field-lbl">Fecha de facturación</span>
                <div className="doc-static">
                  <CalendarDays size={15} />
                  <span>
                    {todayLabel} · {clockSeconds(now)}
                  </span>
                </div>
              </div>
              <label className="toggle-row">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                />
                <Mail size={15} />
                <span>Enviar factura por correo</span>
              </label>
              {sendEmail && (
                <div className="email-chip">
                  {customer?.email ?? "sin-correo@consumidor.local"}
                </div>
              )}
              <label className="doc-field">
                Observaciones de venta
                <textarea
                  rows={2}
                  className="form-control"
                  placeholder="Nota interna o detalle del comprobante"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <div className="doc-divider" />
              <div className="spread doc-items-meta">
                <span>
                  {chosen.reduce((s, i) => s + i.qty, 0)} producto(s)
                </span>
                <button
                  className="link-action"
                  onClick={() => {
                    setStep("split");
                    enter("");
                    warn("");
                  }}
                >
                  Editar división
                </button>
              </div>
              <div className="mini-lines">
                {chosen.map(
                  (i) =>
                    i.qty > 0 && (
                      <div className="spread mini-line" key={i.dish}>
                        <span>
                          {i.qty}× {i.name}
                        </span>
                        <b>{money(i.price * i.qty)}</b>
                      </div>
                    ),
                )}
              </div>
            </section>

            {/* Column 2: Cliente & Métodos de pago */}
            <section className="cash-card client-card">
              <div className="card-kicker">
                <UserRound size={15} />
                <h3>Cliente y método de pago</h3>
              </div>
              <div className="customer-box">
                <div className="customer-head">
                  <div className="owner-avatar">
                    <UserRound size={16} />
                  </div>
                  <div>
                    <strong>
                      {customer
                        ? customer.name + " " + customer.last
                        : "Consumidor final"}
                    </strong>
                    <small>
                      {customer?.email ?? "Sin correo electrónico"}
                    </small>
                  </div>
                </div>
                <div className="customer-meta">
                  <span>
                    <Phone size={13} />
                    {customer?.phone ?? "No definido"}
                  </span>
                  <span>
                    {o.guests} {o.guests === 1 ? "comensal" : "comensales"}
                  </span>
                </div>
              </div>

              <div className="methods-block">
                <span className="field-lbl">Método de pago</span>
                <div className="methods">
                  {(["Efectivo", "Tarjeta", "SINPE"] as const).map((m, k) => {
                    const Icon = [Banknote, CreditCard, Smartphone][k];
                    return (
                      <button
                        key={m}
                        aria-pressed={m === method}
                        onClick={() => {
                          choose(m);
                          setRef("");
                        }}
                      >
                        <Icon size={20} />
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              {!cash && (
                <label className="doc-field">
                  Referencia de {method} (opcional)
                  <input
                    className="form-control"
                    maxLength={40}
                    placeholder={
                      method === "SINPE"
                        ? "Ej. comprobante SINPE ficticio"
                        : "Ej. últimos 4 dígitos"
                    }
                    value={reference}
                    onChange={(e) => setRef(e.target.value)}
                  />
                  <small>
                    Se registrará el monto exacto de la cuenta. Usa solo
                    referencias ficticias.
                  </small>
                </label>
              )}

              <div className="pay-summary-box">
                <div className="spread">
                  <span>Subtotal</span>
                  <span>{money(dueParts.sub)}</span>
                </div>
                <div className="spread">
                  <span>IVA (13% incl.)</span>
                  <span>{money(dueParts.tax)}</span>
                </div>
                <div className="spread sum-due">
                  <span>Total a pagar</span>
                  <b>{money(due)}</b>
                </div>
                {pending > 0 && (
                  <div className="spread sum-pending">
                    <span>Saldo pendiente</span>
                    <b>{money(pending)}</b>
                  </div>
                )}
              </div>
            </section>

            {/* Column 3: Caja Táctil & Dual Currency */}
            <section className="cash-card cash-pad">
              <div className="dual-total">
                <div>
                  <span className="total-lbl">TOTAL</span>
                  <small>{docType}</small>
                </div>
                <div className="text-end">
                  <strong>{money(due)}</strong>
                  <span className="usd-amount">{usd(due)}</span>
                </div>
              </div>

              {cash ? (
                <>
                  <label className="received-label">
                    Dinero recibido
                    <div className="amount">
                      <b>₡</b>
                      <input
                        aria-label="Dinero recibido"
                        autoFocus={window.matchMedia("(pointer: fine)").matches}
                        inputMode="numeric"
                        placeholder="0"
                        value={digits}
                        onChange={(e) =>
                          enter(e.target.value.replace(/\D/g, "").slice(0, 12))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && change >= 0)
                            setStep("confirm");
                        }}
                      />
                      <button
                        type="button"
                        className="backspace-btn"
                        aria-label="Borrar último dígito"
                        onClick={() => enter(digits.slice(0, -1))}
                      >
                        <Delete size={19} />
                      </button>
                    </div>
                  </label>
                  <div className="quick">
                    <button onClick={() => enter(String(due))}>Exacto</button>
                    {[1000, 5000, 10000].map((n) => (
                      <button
                        key={n}
                        onClick={() => {
                          if (received + n < 1e12) enter(String(received + n));
                        }}
                      >
                        +{money(n)}
                      </button>
                    ))}
                  </div>
                  <div className="keypad">
                    {[
                      "7",
                      "8",
                      "9",
                      "4",
                      "5",
                      "6",
                      "1",
                      "2",
                      "3",
                      "C",
                      "0",
                      "00",
                    ].map((n) => (
                      <button
                        key={n}
                        className={n === "C" ? "key-clear" : ""}
                        aria-label={n === "C" ? "Limpiar monto" : n}
                        onClick={() =>
                          enter(
                            n === "C"
                              ? ""
                              : (digits + n)
                                  .replace(/^0+(?=\d)/, "")
                                  .slice(0, 12),
                          )
                        }
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <div
                    className={"spread change " + (change < 0 ? "missing" : "")}
                  >
                    <div>
                      <span>{change < 0 ? "Falta por recibir" : "Cambio"}</span>
                      <small>{usd(Math.abs(change))}</small>
                    </div>
                    <b>{money(Math.abs(change))}</b>
                  </div>
                </>
              ) : (
                <div className="exact-pay-panel">
                  <div className="exact-icon">
                    {method === "Tarjeta" ? (
                      <CreditCard size={34} />
                    ) : (
                      <Smartphone size={34} />
                    )}
                  </div>
                  <h4>Pago exacto con {method}</h4>
                  <p>
                    Se aplicará el cargo exacto por{" "}
                    <strong>{money(due)}</strong> ({usd(due)}) sin vuelto.
                  </p>
                  <div className="spread change">
                    <div>
                      <span>Cambio</span>
                      <small>$0.00</small>
                    </div>
                    <b>{money(0)}</b>
                  </div>
                </div>
              )}
            </section>
          </div>
          {error && <p role="alert" className="text-danger mt-2">{error}</p>}
          <div className="payment-actions">
            <small>Cobro de prueba · Sin validez fiscal · TC ₡{USD_RATE}</small>
            <button
              className="primary cta-pay"
              disabled={!due || change < 0}
              onClick={() => setStep("confirm")}
            >
              <Wallet size={18} />
              Cobrar {money(due)}
            </button>
          </div>
        </>
      ) : (
        <div className="confirmation">
          <div className="payment-check">
            <CheckCheck size={30} />
          </div>
          <small>
            {method} · {docType} · Simulación de pago
          </small>
          <strong>{money(due)}</strong>
          <span className="confirm-usd">{usd(due)}</span>
          <div className="confirm-rows">
            <div className="spread">
              <span>Dinero recibido</span>
              <b>{money(received)}</b>
            </div>
            <div className="spread highlight-row">
              <span>Cambio</span>
              <b>{money(change)}</b>
            </div>
            <div className="spread">
              <span>Saldo pendiente</span>
              <b>{money(pending)}</b>
            </div>
            <div className="spread">
              <span>Tiempo de facturación</span>
              <b>{formatTimer(billingMs)}</b>
            </div>
          </div>
          <div className="payment-actions">
            <button className="ghost" onClick={() => setStep("pay")}>
              Volver
            </button>
            <button className="primary" onClick={commit}>
              <Check size={19} />
              Confirmar pago
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
function Overview({ item: i, recipe }: { item: Item; recipe?: string }) {
  return (
    <>
      <Photo photo={i.photo} />
      <div className="overview-body">
        <span className="overview-title">{i.name}</span>
        {recipe && <small className="overview-recipe">{recipe}</small>}
        <small>
          {i.qty} × {money(i.price)}
        </small>
      </div>
      <span className="qty-pill" aria-hidden="true">
        {i.qty}.00
      </span>
      <b className="total-pill">{money(i.price * i.qty)}</b>
    </>
  );
}
