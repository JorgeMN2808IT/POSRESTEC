import { useState, useEffect, type ComponentType } from "react";
import { Capacitor } from "@capacitor/core";
import {
  ClipboardList,
  Armchair,
  ReceiptText,
  UtensilsCrossed,
  BookOpen,
  ChartNoAxesColumn,
  ChefHat,
  Store,
  Users,
  ChevronsUpDown,
  LogOut,
  ArrowLeftRight,
  ChevronDown,
  Menu,
  CalendarDays,
  X,
  ShoppingBag,
  UserRound,
  Check,
} from "lucide-react";
import { active, type Data, type User } from "./model";
import { seed } from "./fixtures";
import { Profile, Login } from "./Accounts";
import { Tables, Sites, Employees } from "./Admin";
import "./forms.css";
import { Brand, Context, Dialog, useSession } from "./shared";
import { Orders, Billing } from "./Orders";
import { Floor } from "./Floor";
import "./styles.css";
import "./mobile.css";
import "./pos.css";
import "./checkout.css";
import { Kitchen, MyOrders } from "./Kitchen";
import { Purchase, Restaurants } from "./Purchase";
import { Catalog } from "./Catalog";
import { Reports } from "./Rankings";

const manager = {
  Pedidos: ClipboardList,
  Mesas: Armchair,
  Facturación: ReceiptText,
  Platos: UtensilsCrossed,
  Menú: BookOpen,
  Reportes: ChartNoAxesColumn,
};
const navigation: Record<string, Record<string, typeof Store>> = {
  Gerencia: manager,
  Administración: { Restaurantes: Store, Empleados: Users, Mesas: Armchair },
  Chef: { Cocina: ChefHat },
  Cliente: {
    Restaurantes: Store,
    "Mis pedidos": ShoppingBag,
    Perfil: UserRound,
  },
};
const first = (u: User) => Object.keys(navigation[u.role])[0];
const mobile = Capacitor.isNativePlatform() || location.hash === "#cliente";
const key = "resttec:v1";
// Al cambiar entre los accesos web y cliente se vuelve a resolver la sesión local.
window.addEventListener("hashchange", () => location.reload());
const views: Record<string, ComponentType> = {
  Pedidos: Orders,
  Facturación: Billing,
  Mesas: Floor,
  "Mis pedidos": MyOrders,
  Cocina: Kitchen,
  Restaurantes: Restaurants,
  "Nuevo pedido": Purchase,
  Perfil: Profile,
  Empleados: Employees,
  Platos: Catalog,
  Reportes: Reports,
  Menú: () => <Catalog menu />,
};
function Screen({ page }: { page: string }) {
  const { user, site } = useSession();
  if (page === "Nuevo pedido" && !site) return <Restaurants />;
  if (user.role === "Administración") {
    if (page === "Restaurantes") return <Sites />;
    if (page === "Mesas") return <Tables />;
  }
  if (
    (user.role === "Chef" || user.role === "Gerencia") &&
    (!site || !user.sites.includes(site.id))
  )
    return <p>Solicita la asignación a un restaurante en Administración.</p>;
  if (page.startsWith("Mesa ")) {
    const [, number, guests] = page.split(" ");
    return (
      <Purchase initial={Number(number)} initialGuests={Number(guests) || 1} />
    );
  }
  const View = views[page];
  return View ? <View /> : <h1>{page}</h1>;
}
export function App() {
  const [data, setData] = useState<Data>(
    () => JSON.parse(localStorage.getItem(key) || "null") ?? seed(),
  );
  const [uid, setId] = useState(
    location.hash === "#login"
      ? 0
      : Number(
          sessionStorage.getItem(mobile ? "resttec:client" : "resttec:uid") ??
            (mobile ? 0 : 1),
        ),
  );
  const user = data.users.find(
    (u) => u.id === uid && (!mobile || u.role === "Cliente"),
  );
  const [page, setPage] = useState(
      user ? (user.role === "Gerencia" ? "Mesas" : first(user)) : "",
    ),
    [siteId, choose] = useState(user?.sites[0] ?? 1);
  const site =
    data.sites.find((s) => s.id === siteId) ??
    data.sites.find((s) => user?.sites.includes(s.id)) ??
    data.sites[0];
  const [now, tick] = useState(Date.now),
    [message, notify] = useState(""),
    [switching, toggle] = useState(false);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => notify(""), 3000);
      return () => clearTimeout(t);
    }
  }, [message]);
  useEffect(() => {
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify(data));
    function refresh(event: StorageEvent) {
      if (event.key === key && event.newValue)
        setData(JSON.parse(event.newValue));
    }
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  function update(edit: (d: Data) => void) {
    const next = structuredClone(data);
    edit(next);
    localStorage.setItem(key, JSON.stringify(next));
    setData(next);
  }
  function go(name: string) {
    setPage(name);
    window.scrollTo(0, 0);
  }
  function login(u?: User) {
    setId(u?.id ?? 0);
    sessionStorage.setItem(
      mobile ? "resttec:client" : "resttec:uid",
      String(u?.id ?? 0),
    );
    choose(u?.sites[0] ?? 1);
    go(u ? first(u) : "");
    toggle(false);
  }
  const profiles = (
    <div className="d-grid gap-2">
      {data.users
        .filter((u) => u.id <= 6 && (!mobile || u.role === "Cliente"))
        .map((u) => (
          <button key={u.id} className="ghost spread" onClick={() => login(u)}>
            {u.role} · {u.name}
            <ChevronDown />
          </button>
        ))}
    </div>
  );
  if (!user)
    return (
      <Login
        data={data}
        mobile={mobile}
        login={login}
        profiles={profiles}
        register={(u) => {
          update((d) => d.users.push(u));
          login(u);
        }}
      />
    );
  return (
    <Context.Provider
      value={{
        data,
        user,
        now,
        site,
        choose,
        go,
        notify,
        update,
        logout: () => login(),
      }}
    >
      <Shell page={page} change={() => toggle(true)}>
        <Screen key={page + "-" + site?.id + "-" + uid} page={page} />
      </Shell>
      {switching && (
        <Dialog title="Cambiar perfil" close={() => toggle(false)}>
          {profiles}
        </Dialog>
      )}
      {message && (
        <div className="notice" role="status">
          <Check size={18} />
          {message}
        </div>
      )}
    </Context.Provider>
  );
}
function Shell({
  page,
  change,
  children,
}: {
  page: string;
  change: () => void;
  children: React.ReactNode;
}) {
  const { user, now, go, site, data, choose, logout } = useSession();
  const [open, set] = useState(false);
  const count = data.orders.filter(
    (o) => o.site === site?.id && active(o),
  ).length;
  const date = new Date(now).toLocaleDateString("es-CR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const client = user.role === "Cliente";
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const refresh = () => setOnline(navigator.onLine);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    return () => {
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
    };
  }, []);
  const sites = data.sites.filter((s) => user.sites.includes(s.id));
  return (
    <div className={client ? "client" : user.role === "Gerencia" ? "pos" : ""}>
      {open && (
        <button
          className="scrim"
          aria-label="Cerrar menú"
          onClick={() => set(false)}
        />
      )}
      <aside className={open ? "opened" : ""}>
        <div className="spread">
          <Brand />
          <button
            className="mobile-toggle"
            aria-label="Cerrar"
            onClick={() => set(false)}
          >
            <X />
          </button>
        </div>
        <nav>
          {Object.entries(navigation[user.role]).map(([name, Icon], k) => (
            <div key={name}>
              {k === 0 && <h3>Operación</h3>}
              {k === 3 && <h3>Gestión</h3>}
              <button
                className={page === name ? "current" : ""}
                aria-current={page === name ? "page" : undefined}
                onClick={() => {
                  go(name);
                  set(false);
                }}
              >
                <Icon size={20} />
                {name}
                {name === "Pedidos" && <span>{count}</span>}
              </button>
            </div>
          ))}
        </nav>
        <div className="side-actions">
          {!mobile && (
            <button
              aria-label="Cambiar perfil"
              title="Cambiar perfil"
              onClick={() => {
                set(false);
                change();
              }}
            >
              <ArrowLeftRight size={18} />
              Cambiar perfil
            </button>
          )}
          <button
            onClick={logout}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <LogOut size={18} />
            Cerrar sesión
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header>
          <button
            className="mobile-toggle"
            aria-label="Abrir menú"
            onClick={() => set(true)}
          >
            <Menu />
          </button>
          {client ? (
            <Brand />
          ) : user.role === "Administración" ? (
            <b>Administración</b>
          ) : (
            <label className="location">
              <Store size={21} />
              <span>{site?.name ?? "Sin restaurante"}</span>
              <ChevronsUpDown size={16} />
              <select
                aria-label="Restaurante"
                value={site?.id}
                onChange={(e) => {
                  choose(+e.target.value);
                  go(first(user));
                }}
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="date">
            <CalendarDays size={17} />
            {date}
            {user.role === "Gerencia" && (
              <b>
                {new Date(now).toLocaleTimeString("es-CR", {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                })}
              </b>
            )}
          </div>
          <button
            className="profile"
            aria-label="Perfil"
            onClick={() => (mobile ? go("Perfil") : change())}
          >
            <b>
              {user.name[0]}
              {user.last[0]}
            </b>
            <div>
              {user.name} {user.last}
              <small>{user.role}</small>
            </div>
            <ChevronDown size={16} />
          </button>
        </header>
        <main>
          {client && !online && (
            <div className="alert alert-warning" role="status">
              Sin conexión. Tus pedidos quedan en este dispositivo.
            </div>
          )}
          {children}
        </main>
        {client && (
          <nav className="bottom">
            {Object.entries(navigation.Cliente).map(([name, Icon]) => (
              <button
                key={name}
                aria-current={name === page}
                onClick={() => go(name)}
              >
                <Icon size={20} />
                {name}
              </button>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
