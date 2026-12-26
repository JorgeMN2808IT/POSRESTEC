import { useState, type ReactNode, type FormEvent } from "react";
import { getProvinces, getCantons, getDistricts } from "@juniorov/cr-locations";
import { active, type Address, type Data, type User, type Role } from "./model";
import { Brand, Confirm, Dialog, Heading, useSession } from "./shared";

export const value = (f: FormData, name: string) =>
  String(f.get(name) ?? "").trim();
export function Field({
  label,
  name,
  initial,
  type = "text",
  required = true,
  min = 1,
}: {
  label: string;
  name: string;
  initial?: number | string;
  type?: string;
  required?: boolean;
  min?: number;
}) {
  return (
    <label>
      {label}
      <input
        className="form-control"
        name={name}
        defaultValue={initial}
        type={type}
        required={required}
        min={type === "number" ? min : undefined}
        max={
          type === "date"
            ? new Date().toISOString().slice(0, 10)
            : type === "number"
              ? 99999999
              : undefined
        }
        maxLength={100}
        minLength={type === "password" ? 6 : undefined}
        pattern={
          type === "tel"
            ? "[0-9 ]{8,16}(, *[0-9 ]{8,16})*"
            : type === "text"
              ? ".*\\S.*"
              : undefined
        }
        placeholder={type === "tel" ? "8888 0000, 8888 0001" : undefined}
      />
    </label>
  );
}
export function LocationFields({ initial }: { initial?: Address }) {
  const [p, province] = useState(initial?.province ?? ""),
    [c, canton] = useState(initial?.canton ?? "");
  return (
    <>
      {[
        { list: getProvinces(), title: "Provincia", name: "province", id: p },
        { list: getCantons(p), title: "Cantón", name: "canton", id: c },
        {
          list: getDistricts(p, c),
          title: "Distrito",
          name: "district",
          id: initial?.district,
        },
      ].map(({ list, title, name, id }, i) => (
        <label key={name + (i ? p : "") + (i === 2 ? c : "")}>
          {title}
          <select
            className="form-select"
            required
            name={name}
            defaultValue={id ?? ""}
            onChange={(e) => {
              if (!i) {
                province(e.target.value);
                canton("");
              } else if (i === 1) canton(e.target.value);
            }}
          >
            <option value="">Seleccionar</option>
            {list.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
      ))}
    </>
  );
}
export function readLocation(f: FormData) {
  return {
    province: value(f, "province"),
    canton: value(f, "canton"),
    district: value(f, "district"),
  };
}
export const phonesValid = (f: FormData) =>
  value(f, "phone")
    .split(",")
    .every((n) => /^\d{8}$/.test(n.replaceAll(" ", "")));

// Verificador local exclusivo de la demostración. La autorización real corresponde a la API.
async function verifier(password: string, salt: string = crypto.randomUUID()) {
  const encode = new TextEncoder();
  const k = await crypto.subtle.importKey(
    "raw",
    encode.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encode.encode(salt),
      iterations: 600000,
      hash: "SHA-256",
    },
    k,
    256,
  );
  return salt + ":" + btoa(String.fromCharCode(...new Uint8Array(bits)));
}
type UserFormProps = {
  initial?: User;
  data: Data;
  save: (u: User) => void;
  client?: boolean;
};
export function UserForm({
  initial: u,
  data,
  save,
  client = false,
}: UserFormProps) {
  const [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = value(f, "email").toLowerCase(),
      document = value(f, "document");
    if (
      data.users.some(
        (v) =>
          v.id !== u?.id &&
          (v.email === email || (client && v.document === document)),
      )
    )
      return warn("El correo o la cédula ya están registrados.");
    if (!phonesValid(f))
      return warn(
        "Cada teléfono debe tener ocho dígitos. Sepáralos con comas.",
      );
    const sites = f.getAll("sites").map(Number);
    if (
      u &&
      data.orders.some(
        (o) =>
          o.chef === u.id &&
          active(o) &&
          (!sites.includes(o.site) || value(f, "role") !== "Chef"),
      )
    )
      return warn("Hay pedidos asignados a este chef.");
    const pwd = String(f.get("password"));
    if (pwd && !crypto.subtle)
      return warn("Usa localhost o HTTPS para crear la contraseña de prueba.");
    wait(true);
    try {
      save({
        ...readLocation(f),
        id: u?.id ?? Date.now(),
        name: value(f, "name"),
        last: value(f, "last"),
        email,
        document,
        phone: value(f, "phone"),
        birth: value(f, "birth"),
        salary: +value(f, "salary"),
        role: client ? "Cliente" : (value(f, "role") as Role),
        sites,
        secret: pwd ? await verifier(pwd) : u?.secret,
      });
    } catch {
      warn("No se pudo guardar el perfil. Intenta de nuevo.");
    } finally {
      wait(false);
    }
  }
  return (
    <form onSubmit={submit} className="fields">
      <Field label="Nombre" name="name" initial={u?.name} />
      <Field label="Apellidos" name="last" initial={u?.last} />
      {client ? (
        <Field label="Cédula" name="document" initial={u?.document} />
      ) : (
        <Field
          label="Salario (₡)"
          name="salary"
          type="number"
          initial={u?.salary}
        />
      )}
      <Field
        label="Fecha de nacimiento"
        name="birth"
        type="date"
        initial={u?.birth}
      />
      <LocationFields initial={u} />
      <Field label="Teléfonos" name="phone" type="tel" initial={u?.phone} />
      <Field
        label="Correo electrónico"
        name="email"
        type="email"
        initial={u?.email}
      />
      <Field
        label={
          u ? "Nueva contraseña (opcional)" : "Contraseña (mín. 6 caracteres)"
        }
        name="password"
        type="password"
        required={!u}
      />
      {!client && (
        <>
          <label>
            Rol
            <select name="role" className="form-select" defaultValue={u?.role}>
              <option>Chef</option>
              <option>Gerencia</option>
              <option>Administración</option>
            </select>
          </label>
          <fieldset className="full">
            <legend>Restaurantes asignados</legend>
            {data.sites.map((s) => (
              <label key={s.id} className="me-3">
                <input
                  type="checkbox"
                  name="sites"
                  value={s.id}
                  defaultChecked={u?.sites.includes(s.id)}
                />{" "}
                {s.name}
              </label>
            ))}
          </fieldset>
        </>
      )}
      <small className="full">
        Demostración local. Usa solo datos ficticios.
      </small>
      {error && (
        <div className="full text-danger" role="alert">
          {error}
        </div>
      )}
      <button className="primary full" disabled={busy}>
        {u ? "Guardar cambios" : client ? "Crear cuenta" : "Guardar empleado"}
      </button>
    </form>
  );
}
export function Profile() {
  const { user, data, update, logout, notify } = useSession();
  return (
    <>
      <Heading title="Mi perfil">
        <button className="ghost" onClick={logout}>
          Cerrar sesión
        </button>
      </Heading>
      <div className="panel">
        <UserForm
          data={data}
          initial={user}
          client
          save={(u) => {
            update((d) => {
              d.users = d.users.map((v) => (v.id === u.id ? u : v));
            });
            notify("Perfil actualizado");
          }}
        />
        <div className="ruled">
          <Confirm
            text="Se eliminará tu perfil local y se cerrará tu sesión."
            action={() => {
              update((d) => {
                d.users = d.users.filter((v) => v.id !== user.id);
                d.orders
                  .filter((o) => o.user === user.id)
                  .forEach((o) => {
                    o.user = 0;
                    if (o.feedback) o.feedback.user = 0;
                  });
              });
              logout();
            }}
          >
            Eliminar mi cuenta
          </Confirm>
        </div>
      </div>
    </>
  );
}
export function Login({
  data,
  mobile,
  login,
  register,
  profiles,
}: {
  data: Data;
  mobile: boolean;
  login: (u: User) => void;
  register: (u: User) => void;
  profiles: ReactNode;
}) {
  const [error, warn] = useState(""),
    [show, set] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      password = String(f.get("password"));
    const user = data.users.find(
      (u) =>
        u.email === value(f, "email").toLowerCase() &&
        (!mobile || u.role === "Cliente"),
    );
    if (
      user &&
      (user.secret
        ? crypto.subtle &&
          (await verifier(password, user.secret.split(":")[0])) === user.secret
        : password === "RestTEC1")
    )
      login(user);
    else warn("Revisa el correo y la contraseña de prueba.");
  }
  return (
    <main className="login">
      <div className="panel">
        <Brand />
        <h1 className="my-4">Iniciar sesión</h1>
        <form className="d-grid gap-3" onSubmit={submit}>
          <Field name="email" label="Correo electrónico" type="email" />
          <Field name="password" label="Contraseña" type="password" />
          {error && (
            <span role="alert" className="text-danger">
              {error}
            </span>
          )}
          <button className="primary">Ingresar</button>
        </form>
        <button className="detail w-100 mt-2" onClick={() => set(true)}>
          Crear cuenta de cliente
        </button>
        <details className="ruled" open={mobile}>
          <summary className="mb-3">Perfiles de prueba</summary>
          {profiles}
        </details>
        {show && (
          <Dialog wide title="Crear cuenta" close={() => set(false)}>
            <UserForm client data={data} save={register} />
          </Dialog>
        )}
      </div>
    </main>
  );
}
