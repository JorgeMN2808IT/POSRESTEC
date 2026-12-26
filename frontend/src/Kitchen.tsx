import { useState } from "react";
import { Star, Check, ChefHat } from "lucide-react";
import {
  active,
  clock,
  money,
  pad,
  percent,
  remaining,
  take,
  total,
  type Order,
} from "./model";
import {
  Dialog,
  Empty,
  Heading,
  OrderTimer,
  Photo,
  Status,
  tableName,
  useSession,
} from "./shared";

function Progress({ order: o }: { order: Order }) {
  const { now, user, update } = useSession();
  return (
    <>
      {o.items.map((i, index) => {
        const seconds = Math.ceil(remaining(o, i, now) / 1000);
        const left = percent(o, i, now);
        return (
          <div className="ruled" key={i.dish}>
            <div className="line">
              <Photo photo={i.photo} />
              <div>
                {i.qty} × {i.name}
                <small>
                  {i.done
                    ? "Completado"
                    : seconds === 0
                      ? "Falta confirmación del chef"
                      : user.role === "Cliente"
                        ? left + "% restante"
                        : pad(Math.floor(seconds / 60)) +
                          ":" +
                          pad(seconds % 60) +
                          " restantes"}
                  {!i.done && " · Est. " + clock(o.created + i.minutes * 60000)}
                </small>
              </div>
            </div>
            <progress
              aria-label={"Avance de " + i.name}
              max="100"
              value={i.done ? 100 : Math.min(99, 100 - left)}
            />
            {o.chef === user.id && !i.done && (
              <button
                className="detail w-100"
                onClick={() =>
                  update((d) => {
                    d.orders.find((v) => v.id === o.id)!.items[index].done =
                      true;
                  })
                }
              >
                <Check size={16} />
                Confirmar plato listo
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}
export function Kitchen() {
  const { data, site, user, update, notify } = useSession();
  const orders = data.orders.filter(
    (o) => o.site === site.id && active(o) && !o.delivered,
  );
  const groups = Array.from(
    new Set([0, user.id, ...orders.map((o) => o.chef ?? 0)]),
  );
  return (
    <>
      <Heading title="Cocina" />
      {groups.map((id) => {
        const chef = data.users.find((u) => u.id === id);
        const list = orders.filter((o) => (o.chef ?? 0) === id);
        return (
          <section key={id} className="mb-4">
            <h2 className="line mb-3">
              <ChefHat />
              {chef
                ? chef.name +
                  " " +
                  chef.last +
                  (id === user.id ? " · Mis pedidos" : "")
                : "Sin asignar"}{" "}
              ({list.length})
            </h2>
            {!list.length && <Empty>No hay pedidos en este grupo.</Empty>}
            <div className="tiles">
              {list.map((o) => (
                <article className="panel" key={o.id}>
                  <div className="spread mb-2">
                    <b>
                      {tableName(o.table)} · #{o.id}
                    </b>
                    <Status o={o} />
                  </div>
                  <OrderTimer o={o} />
                  <Progress order={o} />
                  {!id && (
                    <button
                      className="primary w-100"
                      onClick={() => {
                        update((d) => take(d, o.id, user.id));
                        notify("Pedido asignado a tu cocina");
                      }}
                    >
                      Tomar pedido
                    </button>
                  )}
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
export function MyOrders() {
  const { data, user, go } = useSession();
  const [review, set] = useState(0);
  const orders = data.orders.filter((o) => o.user === user.id).reverse();
  return (
    <>
      <Heading title="Mis pedidos">
        <button className="primary" onClick={() => go("Restaurantes")}>
          Nuevo pedido
        </button>
      </Heading>
      {!orders.length && <Empty>Todavía no has hecho un pedido.</Empty>}
      <div className="tiles">
        {orders.map((o) => (
          <article className="panel" key={o.id}>
            <div className="spread">
              <h2>Pedido #{o.id}</h2>
              <Status o={o} />
            </div>
            <small className="mb-2">
              {data.sites.find((s) => s.id === o.site)?.name} ·{" "}
              {tableName(o.table)} · {clock(o.created)}
            </small>
            <OrderTimer o={o} />
            <Progress order={o} />
            <div className="spread">
              <b>Total</b>
              <b>{money(total(o.items))}</b>
            </div>
            {o.delivered && (
              <div className="ruled">
                {o.feedback ? (
                  <>
                    <b>{"★".repeat(o.feedback.stars)}</b>
                    <p>{o.feedback.comment}</p>
                    <small>
                      {new Date(o.feedback.date).toLocaleString("es-CR")}
                    </small>
                  </>
                ) : (
                  <button className="primary w-100" onClick={() => set(o.id)}>
                    Calificar pedido
                  </button>
                )}
              </div>
            )}
            {review === o.id && <Feedback order={o} close={() => set(0)} />}
          </article>
        ))}
      </div>
    </>
  );
}
function Feedback({ order, close }: { order: Order; close: () => void }) {
  const { update, user } = useSession();
  const [stars, set] = useState(0),
    [comment, write] = useState("");
  return (
    <Dialog title="¿Cómo fue tu experiencia?" close={close}>
      <div className="line mb-3">
        {[1, 2, 3, 4, 5].map((n) => (
          <button aria-label={n + " estrellas"} key={n} onClick={() => set(n)}>
            <Star size={32} fill={n <= stars ? "orange" : "none"} />
          </button>
        ))}
      </div>
      <textarea
        className="form-control"
        aria-label="Comentario"
        placeholder="Escribe un comentario"
        value={comment}
        onChange={(e) => write(e.target.value)}
      />
      <button
        className="primary mt-3"
        disabled={!stars || !comment.trim()}
        onClick={() => {
          update((d) => {
            d.orders.find((o) => o.id === order.id)!.feedback = {
              stars,
              comment,
              date: Date.now(),
              user: user.id,
            };
          });
          close();
        }}
      >
        Enviar calificación
      </button>
    </Dialog>
  );
}
