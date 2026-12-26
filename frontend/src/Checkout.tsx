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
} from "lucide-react";
import {
  bill,
  money,
  total,
  pad,
  type Order,
  type Payment,
  type Item,
} from "./model";
import { Dialog, Photo, tableName, useSession } from "./shared";

type Props = { o: Order; close: () => void; direct?: boolean };
export function Checkout({ o, close, direct = false }: Props) {
  const { data, site, update, notify } = useSession();
  const left = o.items.map((i) => i.qty - i.billed);
  const [counts, setCounts] = useState(() => left.map((n) => (direct ? n : 0)));
  const [step, setStep] = useState(direct ? "pay" : "split");
  const [method, choose] = useState<Payment["method"]>("Efectivo");
  const [digits, enter] = useState(""),
    [reference, setRef] = useState("");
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
        number = bill(d, o.id, counts, {
          method,
          received,
          change,
          reference: cash ? undefined : reference.trim() || undefined,
        }).number;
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
  return (
    <Dialog
      variant="checkout"
      title={
        split
          ? "Dividir cuenta"
          : step === "pay"
            ? "Cobrar cuenta"
            : "Confirmar pago"
      }
      close={close}
    >
      <div className="payment-sub">
        {site.name} <span>·</span> {tableName(o.table)} <span>·</span> Pedido #
        {o.id}
      </div>
      {split ? (
        <>
          <div className="transfer">
            {[rest, chosen].map((group, side) => {
              const count = group.reduce((s, i) => s + i.qty, 0);
              return (
                <section className="cash-card" key={side}>
                  <div className="spread">
                    <h3>
                      {side ? "Esta factura" : "Por asignar"} <em>{count}</em>
                    </h3>
                    <button
                      disabled={!count}
                      onClick={() => setCounts(side ? left.map(() => 0) : left)}
                    >
                      {side ? "Devolver todo" : "Pasar todo"}
                    </button>
                  </div>
                  <div className="cash-lines">
                    {group.map(
                      (item, k) =>
                        item.qty > 0 && (
                          <button
                            key={k}
                            className="transfer-line"
                            aria-label={
                              (side ? "Devolver " : "Pasar ") + item.name
                            }
                            onClick={() =>
                              setCounts(
                                counts.map((n, j) =>
                                  k === j ? n + (side ? -1 : 1) : n,
                                ),
                              )
                            }
                          >
                            {side === 1 && <ArrowLeft />}
                            <Overview item={item} />
                            {!side && <ArrowRight />}
                          </button>
                        ),
                    )}
                    {!count && (
                      <div className="cash-empty">
                        <ReceiptText />
                        <span>
                          {side
                            ? "Elige los productos que quieres cobrar."
                            : "Todos los productos están en la factura."}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="spread cash-total">
                    {side ? "Total a cobrar" : "Saldo pendiente"}
                    <b>{money(total(group))}</b>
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
          <div className="transfer pay-view">
            <section className="cash-card">
              <h3>Resumen de la cuenta</h3>
              <small>
                {customer
                  ? customer.name + " " + customer.last
                  : "Consumidor final"}{" "}
                · {o.guests} {o.guests === 1 ? "comensal" : "comensales"}
              </small>
              <div className="cash-lines">
                {chosen.map(
                  (i) =>
                    i.qty > 0 && (
                      <div className="transfer-line" key={i.dish}>
                        <Overview item={i} />
                      </div>
                    ),
                )}
              </div>
              <div className="spread cash-total">
                Total a pagar <b>{money(due)}</b>
              </div>
              {pending > 0 && (
                <div className="spread">
                  Saldo pendiente <b>{money(pending)}</b>
                </div>
              )}
              <button
                className="ghost"
                onClick={() => {
                  setStep("split");
                  enter("");
                  warn("");
                }}
              >
                Editar división
              </button>
            </section>
            <section className="cash-card cash-pad">
              <h3>Método de pago</h3>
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
                      <Icon size={21} />
                      {m}
                    </button>
                  );
                })}
              </div>
              {cash ? (
                <>
                  <label>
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
                        aria-label="Borrar último dígito"
                        onClick={() => enter(digits.slice(0, -1))}
                      >
                        <Delete size={20} />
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
                    <span>{change < 0 ? "Falta por recibir" : "Cambio"}</span>
                    <b>{money(Math.abs(change))}</b>
                  </div>
                </>
              ) : (
                <label>
                  Referencia de {method} (opcional)
                  <input
                    className="form-control mb-2"
                    maxLength={40}
                    value={reference}
                    onChange={(e) => setRef(e.target.value)}
                  />
                  <small>
                    Se registrará el monto exacto de la cuenta. Usa solo
                    referencias ficticias.
                  </small>
                </label>
              )}
            </section>
          </div>
          {error && <p role="alert">{error}</p>}
          <div className="payment-actions">
            <small>Cobro de prueba · Sin validez fiscal</small>
            <button
              className="primary"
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
          <small>{method} · Simulación de pago</small>
          <strong>{money(due)}</strong>
          <div className="spread">
            Dinero recibido <b>{money(received)}</b>
          </div>
          <div className="spread">
            Cambio <b>{money(change)}</b>
          </div>
          <div className="spread">
            Saldo pendiente <b>{money(pending)}</b>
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
function Overview({ item: i }: { item: Item }) {
  return (
    <>
      <Photo photo={i.photo} />
      <div>
        {i.name}
        <small>
          {i.qty} × {money(i.price)}
        </small>
      </div>
      <b>{money(i.price * i.qty)}</b>
    </>
  );
}
