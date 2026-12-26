import {
  categories,
  createOrder,
  take,
  type Data,
  type Dish,
  type Role,
  type User,
} from "./model.ts";
function dish(
  photo: number,
  name: string,
  description: string,
  ingredients: string,
  minutes: number,
  kcal: number,
  ...groups: number[]
): Dish {
  return {
    id: photo + 1,
    photo,
    name,
    description,
    ingredients: ingredients.split(", "),
    minutes,
    kcal,
    categories: groups.map((i) => categories[i]),
    required: photo < 6,
  };
}
const dishes = [
  dish(
    0,
    "Casado",
    "Arroz blanco, frijoles, ensalada, plátano maduro frito, picadillo, pollo, res, cerdo o pescado a elegir y té frío.",
    "Arroz, frijoles, lechuga, plátano, picadillo, proteína, té",
    14,
    790,
    1,
    2,
  ),
  dish(
    1,
    "Arroz con pollo",
    "Con ensalada rusa, papas tostadas, frijoles molidos y té frío.",
    "Arroz, pollo, vegetales, papa, frijoles, té",
    12,
    670,
    1,
    2,
  ),
  dish(
    2,
    "Gallo pinto",
    "Arroz y frijoles sofritos con cebolla, chile dulce, cilantro y salsa Lizano. Con huevo, natilla, queso fresco, plátano maduro y café.",
    "Arroz, frijoles, cebolla, chile dulce, cilantro, salsa Lizano, huevo, natilla, queso, plátano, café",
    8,
    640,
    0,
  ),
  dish(
    3,
    "Olla de carne",
    "Caldo casero de res con verduras, plátano verde y té frío.",
    "Res, yuca, chayote, elote, zanahoria, papa, plátano verde, té",
    18,
    550,
    1,
    2,
  ),
  dish(
    4,
    "Sopa de albóndigas",
    "Albóndigas de carne con fideos y té frío.",
    "Res, fideos, caldo, té",
    13,
    410,
    1,
    2,
  ),
  dish(
    5,
    "Sopa de mondongo",
    "Mondongo, verduras y tubérculos con té frío.",
    "Mondongo, papa, zanahoria, yuca, té",
    18,
    520,
    1,
    2,
  ),
  dish(
    6,
    "Ensalada de pollo",
    "Pollo al grill, aguacate y tomate cherry.",
    "Pollo, lechuga, tomate, aguacate",
    7,
    350,
    3,
  ),
  dish(
    7,
    "Flan de caramelo",
    "Flan casero con caramelo y menta.",
    "Leche, azúcar, huevo, menta",
    2,
    240,
    4,
  ),
  dish(
    8,
    "Capuchino",
    "Espresso de café de Tarrazú con leche espumada.",
    "Café, leche",
    3,
    120,
    5,
  ),
  {
    ...dish(
      9,
      "Empanada de queso",
      "Masa de maíz con queso fresco.",
      "Maíz, queso",
      5,
      250,
      10,
    ),
    photo: undefined,
  },
];
const address = { province: "3", canton: "01", district: "01" };
export const account = (
  id: number,
  name: string,
  last: string,
  role: Role,
  login: string,
): User => ({
  ...address,
  id,
  name,
  last,
  role,
  email: login + "@resttec.test",
  birth: "1994-04-23",
  phone: "8888" + String(id).padStart(4, "0"),
  document: String(300000000 + id),
  salary: 550000,
  sites: [1, 2, 3],
});
export const users = [
  account(1, "Sofía", "Vargas", "Gerencia", "gerencia"),
  account(2, "Diego", "Mora", "Chef", "chef"),
  account(3, "Laura", "Solís", "Administración", "admin"),
  account(4, "Valeria", "Rojas", "Cliente", "cliente"),
  account(5, "Pablo", "Castro", "Chef", "pablo"),
  account(6, "Natalia", "Ruiz", "Cliente", "natalia"),
];
export function seed(): Data {
  const sites = ["La Casona", "Café Central", "El Fogón"].map((name, k) => ({
    ...address,
    province: ["3", "1", "4"][k],
    id: k + 1,
    name,
    phone: "2550 700" + k,
    capacity: 80,
    manager: ["Sofía Vargas", "María Rojas", "Daniel Arias"][k],
    nextBill: 1,
    tables: Array.from({ length: 16 }, (_, i) => ({
      number: i + 1,
      reserved: k === 0 && i === 10,
      capacity: [4, 4, 6, 4, 2, 6, 4, 4][i % 8],
      period: "07:00 – 22:00",
    })),
    menu: dishes
      .filter((d) => d.required || d.id !== 11 - k)
      .map((d) => {
        const price =
          [5200, 4500, 3200, 4900, 3800, 4200, 3900, 1800, 1600, 1200][
            d.id - 1
          ] +
          k * 100;
        return { dish: d.id, price, cost: Math.floor(price * 0.45) };
      }),
  }));
  const data: Data = { sites, users, dishes, orders: [], bills: [] };
  const orders = [
    [4, 3, 26, 2, 1, 1, 2, 8],
    [7, 2, 21, 5, 4, 7, 9],
    [12, 4, 17, 2, 2, 2, 5, 8],
    [2, 2, 14, 5, 3, 9, 9],
    [8, 3, 11, 2, 6, 1, 7],
    [5, 2, 9, 0, 5, 8, 9],
    [10, 2, 6, 5, 2, 7],
    [1, 2, 4, 0, 3, 8],
    [6, 4, 2, 0, 4, 4, 1, 9],
  ];
  orders.forEach(([table, guests, elapsed, chef, ...ids], k) => {
    const cart: Record<number, number> = {};
    ids.forEach((id) => (cart[id] = (cart[id] || 0) + 1));
    const o = createOrder(
      data,
      sites[0],
      table,
      guests,
      k === 0 ? 4 : 6,
      cart,
      Date.now() - elapsed * 60000,
    );
    o.id = 1042 + k;
    data.orders.push(o);
    if (chef) take(data, o.id, chef);
    if (k === 0 || k === 3) o.items.forEach((i) => (i.done = true));
  });
  return data;
}
