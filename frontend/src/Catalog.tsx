import { useState } from "react";
import { LockKeyhole, Plus } from "lucide-react";
import { categories, money, nextId, type Dish } from "./model";
import {
  Confirm,
  Dialog,
  Empty,
  Heading,
  Photo,
  SearchBox,
  useSession,
} from "./shared";
import { Field, value } from "./Accounts";

export function Catalog({ menu = false }: { menu?: boolean }) {
  const { site, data, update } = useSession();
  const [edit, set] = useState<Dish | null>(),
    [query, search] = useState(""),
    [error, warn] = useState("");
  const open = (d: Dish | null) => {
    warn("");
    set(d);
  };
  const options = data.dishes.filter(
    (d) => !site.menu.some((m) => m.dish === d.id),
  );
  const price = site.menu.find((m) => m.dish === edit?.id);
  const list = data.dishes.filter(
    (d) =>
      (!menu || site.menu.some((m) => m.dish === d.id)) &&
      d.name.toLowerCase().includes(query.toLowerCase()),
  );
  function remove(id: number) {
    update((data) => {
      if (!menu) data.dishes = data.dishes.filter((d) => d.id !== id);
      for (const s of data.sites)
        if (!menu || s.id === site.id)
          s.menu = s.menu.filter((m) => m.dish !== id);
    });
  }
  return (
    <>
      <Heading title={menu ? "Menú de " + site.name : "Platos"}>
        <button
          className="primary"
          disabled={menu && !options.length}
          onClick={() => open(null)}
        >
          <Plus />
          {menu ? "Agregar al menú" : "Nuevo plato"}
        </button>
      </Heading>
      <div className="toolbar">
        <SearchBox placeholder="Buscar plato" value={query} onChange={search} />
        {menu && !options.length && (
          <small>El menú incluye todo el catálogo.</small>
        )}
      </div>
      <div className="tiles">
        {list.map((d) => {
          const m = site.menu.find((v) => v.dish === d.id);
          return (
            <article className="panel d-flex flex-column" key={d.id}>
              <div className="line mb-3">
                <Photo photo={d.photo} />
                <div>
                  <h2>{d.name}</h2>
                  <small>{d.categories.join(" · ")}</small>
                </div>
              </div>
              {menu && m ? (
                <p>
                  Costo {money(m.cost)} · Precio <b>{money(m.price)}</b>
                </p>
              ) : (
                <>
                  <p>{d.description}</p>
                  <small className="mb-3">
                    {d.minutes} min · {d.kcal} kcal · {d.ingredients.length}{" "}
                    ingredientes
                  </small>
                </>
              )}
              <div className="spread mt-auto">
                <button className="ghost" onClick={() => open(d)}>
                  Editar
                </button>
                {d.required ? (
                  <small className="line">
                    <LockKeyhole size={14} />
                    Obligatorio
                  </small>
                ) : (
                  <Confirm
                    text={
                      menu
                        ? "¿Quitar esta opción del menú de " + site.name + "?"
                        : "¿Eliminar este plato del catálogo y de todos los menús?"
                    }
                    action={() => remove(d.id)}
                  >
                    {menu ? "Quitar" : "Eliminar"}
                  </Confirm>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {!list.length && <Empty>No se encontraron platos.</Empty>}
      {edit !== undefined && (
        <Dialog
          wide={!menu}
          title={
            menu
              ? (edit?.name ?? "Agregar al menú")
              : edit
                ? "Editar plato"
                : "Nuevo plato"
          }
          close={() => set(undefined)}
        >
          <form
            className={menu ? "d-grid gap-3" : "fields"}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (menu) {
                const option = {
                  dish: edit?.id ?? +value(f, "dish"),
                  price: +value(f, "price"),
                  cost: +value(f, "cost"),
                };
                update((d) => {
                  const s = d.sites.find((r) => r.id === site.id)!;
                  s.menu = s.menu.filter((m) => m.dish !== option.dish);
                  s.menu.push(option);
                });
              } else {
                const groups = f.getAll("categories").map(String),
                  ingredients = value(f, "ingredients")
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                if (!groups.length || !ingredients.length)
                  return warn(
                    "Indica al menos una categoría y un ingrediente.",
                  );
                const dish: Dish = {
                  id: edit?.id ?? nextId(data.dishes),
                  photo: edit?.photo,
                  required: edit?.required ?? false,
                  name: value(f, "name"),
                  description: value(f, "description"),
                  minutes: +value(f, "minutes"),
                  kcal: +value(f, "kcal"),
                  categories: groups,
                  ingredients,
                };
                update((d) => {
                  if (edit)
                    d.dishes = d.dishes.map((v) =>
                      v.id === dish.id ? dish : v,
                    );
                  else d.dishes.push(dish);
                });
              }
              set(undefined);
            }}
          >
            {menu ? (
              <>
                {!edit && (
                  <label>
                    Plato
                    <select name="dish" required className="form-select">
                      {options.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <Field
                  label="Costo (₡)"
                  name="cost"
                  type="number"
                  min={0}
                  initial={price?.cost}
                />
                <Field
                  label="Precio (₡)"
                  name="price"
                  type="number"
                  initial={price?.price}
                />
              </>
            ) : (
              <>
                <Field
                  label="Nombre del plato"
                  name="name"
                  initial={edit?.name}
                />
                <Field
                  label="Calorías"
                  type="number"
                  name="kcal"
                  min={0}
                  initial={edit?.kcal}
                />
                <Field
                  label="Tiempo base (min)"
                  type="number"
                  name="minutes"
                  initial={edit?.minutes}
                />
                <label className="full">
                  Descripción
                  <textarea
                    name="description"
                    required
                    className="form-control"
                    defaultValue={edit?.description}
                  />
                </label>
                <label className="full">
                  Ingredientes separados por comas
                  <textarea
                    name="ingredients"
                    className="form-control"
                    required
                    defaultValue={edit?.ingredients.join(", ")}
                  />
                </label>
                <fieldset className="full">
                  <legend>Categorías</legend>
                  {categories.map((c) => (
                    <label key={c} className="me-3 mb-2">
                      <input
                        type="checkbox"
                        name="categories"
                        value={c}
                        defaultChecked={edit?.categories.includes(c)}
                      />{" "}
                      {c}
                    </label>
                  ))}
                </fieldset>
              </>
            )}
            {error && (
              <small className="full text-danger" role="alert">
                {error}
              </small>
            )}
            <button className="primary full">
              {menu ? "Guardar en menú" : "Guardar plato"}
            </button>
          </form>
        </Dialog>
      )}
    </>
  );
}
