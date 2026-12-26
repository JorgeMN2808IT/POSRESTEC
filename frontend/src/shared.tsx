import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ChefHat,
  Search,
  Utensils,
  X,
  ChevronRight,
  Timer,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import {
  clock,
  formatTimer,
  orderCountdown,
  pad,
  stateOf,
  type Data,
  type Site,
  type User,
  type Order,
} from "./model";

export interface Session {
  data: Data;
  site: Site;
  user: User;
  now: number;
  update: (edit: (d: Data) => void) => void;
  go: (page: string) => void;
  notify: (message: string) => void;
  choose: (site: number) => void;
  logout: () => void;
}
export const Context = createContext<Session>(null!);
export const useSession = () => useContext(Context);
export function Brand() {
  return (
    <div className="brand">
      <ChefHat size={35} strokeWidth={2.3} />
      <span>
        Rest<b>TEC</b>
      </span>
    </div>
  );
}
export function Photo({ photo }: { photo?: number }) {
  return photo === undefined ? (
    <span className="photo placeholder-photo">
      <Utensils />
    </span>
  ) : (
    <span
      aria-hidden
      className="photo"
      style={{
        backgroundPosition:
          (photo % 3) * 50 + "% " + Math.floor(photo / 3) * 50 + "%",
      }}
    />
  );
}
export function Dialog({
  variant = "",
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  variant?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={variant || (wide ? "wide" : "")}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="p-4">
        <div className="spread mb-3">
          <h2>{title}</h2>
          <button className="icon" aria-label="Cerrar" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Heading({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="spread heading">
      <h1>{title}</h1>
      {children}
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Buscar mesa o pedido",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="search">
      <Search size={18} />
      <input
        aria-label={placeholder}
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
export function Status({ o }: { o: Order }) {
  return (
    <span className="status" data-status={stateOf(o)}>
      {stateOf(o)}
    </span>
  );
}
export function OrderTimer({
  o,
  compact = false,
}: {
  o: Order;
  compact?: boolean;
}) {
  const { now } = useSession();
  const c = orderCountdown(o, now);
  const Icon =
    c.state === "overdue"
      ? AlertTriangle
      : c.state === "ready" || c.state === "delivered"
        ? CheckCircle2
        : Timer;
  if (compact) {
    const label =
      c.state === "delivered"
        ? "Entregada"
        : c.state === "ready"
          ? "Lista"
          : c.state === "overdue"
            ? "+" + formatTimer(c.overdueMs)
            : formatTimer(c.remainingMs);
    return (
      <span className="timer-pill" data-timer={c.state} aria-label="Tiempo estimado de salida">
        <Icon size={12} />
        {label}
      </span>
    );
  }
  return (
    <div className="order-timer" data-timer={c.state} aria-live="off">
      <div className="timer-row">
        <span className="timer-main">
          <Icon size={14} />
          {c.state === "delivered" ? (
            <span>Orden entregada</span>
          ) : c.state === "ready" ? (
            <span>Orden lista para entregar</span>
          ) : c.state === "overdue" ? (
            <>
              <span>Retraso</span>
              <b>+{formatTimer(c.overdueMs)}</b>
            </>
          ) : (
            <>
              <span>Sale en</span>
              <b>{formatTimer(c.remainingMs)}</b>
            </>
          )}
        </span>
        <span className="timer-target">
          {c.state === "delivered"
            ? clock(o.delivered!)
            : c.state === "overdue"
              ? "Esperando chef"
              : c.state === "ready"
                ? clock(c.target)
                : "Est. " + clock(c.target)}
        </span>
      </div>
      <div className="timer-track" aria-hidden="true">
        <i style={{ width: c.progress + "%" }} />
      </div>
    </div>
  );
}
export const tableName = (n: number) => "Mesa " + pad(n);
export function Confirm({
  text,
  action,
  children,
}: {
  text: string;
  action: () => void;
  children: ReactNode;
}) {
  const [show, set] = useState(false);
  return (
    <>
      <button type="button" className="danger" onClick={() => set(true)}>
        {children}
      </button>
      {show && (
        <Dialog title="Confirmar eliminación" close={() => set(false)}>
          <p>{text}</p>
          <div className="line justify-content-end">
            <button type="button" className="ghost" onClick={() => set(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className="primary red"
              onClick={() => {
                set(false);
                action();
              }}
            >
              Eliminar
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
export function Arrow() {
  return <ChevronRight size={17} />;
}
