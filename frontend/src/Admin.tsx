import { useState } from "react";
import { Armchair, Pencil, Plus, Store, Users } from "lucide-react";
import { active, free, type Site, type Table, type User } from "./model";
import {
  Confirm,
  Dialog,
  Empty,
  Heading,
  tableName,
  useSession,
} from "./shared";
import {
  UserForm,
  LocationFields,
  Field,
  value,
  readLocation,
  phonesValid,
} from "./Accounts";
import { address } from "./Purchase";

export function Employees() {
  const { data, user, update } = useSession();
  const [edit, set] = useState<User | null>();
  const employees = data.users.filter((u) => u.role !== "Cliente");
  return (
    <>
      <Heading title="Empleados">
        <button className="primary" onClick={() => set(null)}>
          <Plus />
          Nuevo empleado
        </button>
      </Heading>
      <div className="tiles">
        {employees.map((u) => (
          <div className="panel" key={u.id}>
            <Users />
            <h2 className="my-2">
              {u.name} {u.last}
            </h2>
            <p>{u.email}</p>
            <b>{u.role}</b>
            <small>
              {data.sites
                .filter((s) => u.sites.includes(s.id))
                .map((s) => s.name)
                .join(" · ") || "Sin asignar"}
            </small>
            {u.id === user.id ? (
              <small>Sesión actual</small>
            ) : (
              <div className="spread mt-3">
                <button className="ghost" onClick={() => set(u)}>
                  Editar y asignar
                </button>
                {!data.orders.some((o) => o.chef === u.id && active(o)) && (
                  <Confirm
                    text={"¿Eliminar a " + u.name + " del equipo?"}
                    action={() =>
                      update((d) => {
                        d.users = d.users.filter((v) => v.id !== u.id);
                      })
                    }
                  >
                    Eliminar
                  </Confirm>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      {edit !== undefined && (
        <Dialog
          wide
          title={edit ? "Editar empleado" : "Nuevo empleado"}
          close={() => set(undefined)}
        >
          <UserForm
            data={data}
            initial={edit ?? undefined}
            save={(u) => {
              update((d) => {
                if (edit) d.users = d.users.map((v) => (v.id === u.id ? u : v));
                else d.users.push(u);
              });
              set(undefined);
            }}
          />
        </Dialog>
      )}
    </>
  );
}
export function Sites() {
  const { data, go, choose, update } = useSession();
  const [edit, set] = useState<Site | null>(),
    [error, warn] = useState("");
  const open = (s: Site | null) => {
    warn("");
    set(s);
  };
  return (
    <>
      <Heading title="Restaurantes">
        <button className="primary" onClick={() => open(null)}>
          <Plus />
          Nuevo restaurante
        </button>
      </Heading>
      <div className="tiles">
        {data.sites.map((s) => (
          <article className="panel" key={s.id}>
            <div className="spread">
              <Store />
              <button
                className="icon"
                aria-label={"Editar " + s.name}
                onClick={() => open(s)}
              >
                <Pencil size={17} />
              </button>
            </div>
            <h2 className="my-2">{s.name}</h2>
            <p>{address(s)}</p>
            <small>Gerente · {s.manager}</small>
            <small>Tel. {s.phone}</small>
            <small>
              {s.capacity} personas · {s.tables.length} mesas
            </small>
            <div className="spread mt-3">
              <button
                className="detail"
                onClick={() => {
                  choose(s.id);
                  go("Mesas");
                }}
              >
                Ver mesas
              </button>
              {data.orders.some((o) => o.site === s.id && active(o)) ? (
                <small>Pedidos activos</small>
              ) : (
                <Confirm
                  text={"¿Eliminar " + s.name + " y sus mesas?"}
                  action={() =>
                    update((d) => {
                      d.sites = d.sites.filter((r) => r.id !== s.id);
                      d.users.forEach(
                        (u) => (u.sites = u.sites.filter((id) => id !== s.id)),
                      );
                    })
                  }
                >
                  Eliminar
                </Confirm>
              )}
            </div>
          </article>
        ))}
      </div>
      {edit !== undefined && (
        <Dialog
          title={edit ? "Editar restaurante" : "Nuevo restaurante"}
          wide
          close={() => set(undefined)}
        >
          <form
            className="fields"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (!phonesValid(f))
                return warn(
                  "Escribe números de ocho dígitos separados por comas.",
                );
              const s: Site = {
                id: Date.now(),
                tables: [],
                nextBill: 1,
                menu: data.dishes
                  .filter((v) => v.required)
                  .map(
                    (v) =>
                      data.sites[0]?.menu.find((m) => m.dish === v.id) ?? {
                        dish: v.id,
                        price: 4000,
                        cost: 2000,
                      },
                  ),
                ...edit,
                ...readLocation(f),
                name: value(f, "name"),
                manager: value(f, "manager"),
                phone: value(f, "phone"),
                capacity: +value(f, "capacity"),
              };
              if (s.tables.some((t) => t.capacity > s.capacity))
                return warn("Hay una mesa con más cupos que el restaurante.");
              update((d) => {
                if (edit) d.sites = d.sites.map((r) => (r.id === s.id ? s : r));
                else d.sites.push(s);
              });
              set(undefined);
            }}
          >
            <Field label="Nombre" name="name" initial={edit?.name} />
            <Field
              label="Capacidad"
              name="capacity"
              initial={edit?.capacity}
              type="number"
            />
            <LocationFields initial={edit ?? undefined} />
            <Field label="Gerente" name="manager" initial={edit?.manager} />
            <Field
              label="Teléfonos"
              name="phone"
              type="tel"
              initial={edit?.phone}
            />
            {error && (
              <span role="alert" className="full text-danger">
                {error}
              </span>
            )}
            <button className="primary full">Guardar restaurante</button>
          </form>
        </Dialog>
      )}
    </>
  );
}
export function Tables() {
  const { data, site, choose, update } = useSession();
  const [edit, set] = useState<Table | null>(),
    [error, warn] = useState("");
  const open = (t: Table | null) => {
    warn("");
    set(t);
  };
  return (
    <>
      <Heading title="Mesas">
        <select
          aria-label="Restaurante"
          value={site?.id}
          onChange={(e) => choose(+e.target.value)}
        >
          {data.sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {site && (
          <button className="primary" onClick={() => open(null)}>
            <Plus />
            Nueva mesa
          </button>
        )}
      </Heading>
      {!site?.tables.length && (
        <Empty>
          {site
            ? "Este restaurante aún no tiene mesas."
            : "Crea un restaurante primero."}
        </Empty>
      )}
      <div className="tiles">
        {site?.tables.map((t) => (
          <div className="panel" key={t.number}>
            <h2 className="line mb-2">
              <Armchair />
              {tableName(t.number)}
            </h2>
            <p>
              {t.capacity} personas · {t.period}
            </p>
            {t.reserved ? (
              <small>Reservada</small>
            ) : free(data.orders, site.id, t.number) ? (
              <div className="spread">
                <button className="ghost" onClick={() => open(t)}>
                  Editar
                </button>
                <Confirm
                  text={"¿Eliminar la mesa " + t.number + "?"}
                  action={() =>
                    update((d) => {
                      d.sites.find((s) => s.id === site.id)!.tables =
                        site.tables.filter((v) => v.number !== t.number);
                    })
                  }
                >
                  Eliminar
                </Confirm>
              </div>
            ) : (
              <small>Ocupada</small>
            )}
          </div>
        ))}
      </div>
      {edit !== undefined && (
        <Dialog
          title={edit ? "Editar mesa" : "Nueva mesa"}
          close={() => set(undefined)}
        >
          <form
            className="d-grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const t = {
                number: +value(f, "number"),
                capacity: +value(f, "capacity"),
                period: value(f, "start") + " – " + value(f, "end"),
              };
              if (
                site.tables.some(
                  (v) => v.number === t.number && v.number !== edit?.number,
                )
              )
                return warn("Ese número de mesa ya existe.");
              if (
                t.capacity > site.capacity ||
                value(f, "start") >= value(f, "end")
              )
                return warn("Revisa la capacidad y el horario.");
              update((d) => {
                const s = d.sites.find((r) => r.id === site.id)!;
                if (edit)
                  s.tables = s.tables.map((v) =>
                    v.number === edit.number ? t : v,
                  );
                else s.tables.push(t);
              });
              set(undefined);
            }}
          >
            <Field
              label="Número"
              name="number"
              type="number"
              initial={edit?.number}
            />
            <Field
              label="Capacidad"
              name="capacity"
              type="number"
              initial={edit?.capacity}
            />
            <Field
              label="Desde"
              name="start"
              type="time"
              initial={edit?.period.slice(0, 5) ?? "07:00"}
            />
            <Field
              label="Hasta"
              name="end"
              type="time"
              initial={edit?.period.slice(-5) ?? "22:00"}
            />
            {error && (
              <span role="alert" className="text-danger">
                {error}
              </span>
            )}
            <button className="primary">Guardar mesa</button>
          </form>
        </Dialog>
      )}
    </>
  );
}
