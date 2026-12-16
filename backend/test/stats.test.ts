import type { OrderStatus } from "@prisma/client";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/db.js";
import { createDrink, createUser, loginAs, resetDb } from "./helpers.js";

const app = createApp();

const FROM = new Date("2026-12-16T00:00:00.000Z");
const TO = new Date("2026-12-17T00:00:00.000Z");
const IN_PERIOD = new Date("2026-12-16T12:00:00.000Z");
const url = (from = FROM, to = TO) =>
  `/api/stats/top-drinks?from=${from.toISOString()}&to=${to.toISOString()}`;

async function managerAgent() {
  const manager = await createUser({ role: "MANAGER" });
  return (await loginAs(app, manager)).agent;
}

/** Naročilo z danimi postavkami, zapisano neposredno v bazo (brez dviga cen). */
async function orderWith(
  items: { drinkId: string; quantity: number; unitPrice: number }[],
  { status = "COMPLETED", completedAt = IN_PERIOD }: { status?: OrderStatus; completedAt?: Date | null } = {},
) {
  const waiter = await createUser({ role: "WAITER" });
  return prisma.order.create({
    data: {
      waiterId: waiter.id,
      status,
      completedAt: status === "COMPLETED" ? completedAt : null,
      items: { create: items },
    },
  });
}

describe("GET /api/stats/top-drinks", () => {
  beforeEach(resetDb);

  it("razvrsti pijače po količini s prihodkom po zaklenjenih cenah in deležem", async () => {
    const beer = await createDrink({ name: "Pivo", category: "Pivo" });
    const mojito = await createDrink({ name: "Mojito", category: "Koktajl", basePrice: 6, minPrice: 5, maxPrice: 9 });
    await orderWith([
      { drinkId: beer.id, quantity: 2, unitPrice: 3 },
      { drinkId: mojito.id, quantity: 1, unitPrice: 6.5 },
    ]);
    await orderWith([{ drinkId: beer.id, quantity: 3, unitPrice: 3.3 }]);
    const agent = await managerAgent();

    const res = await agent.get(url());

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      from: FROM.toISOString(),
      to: TO.toISOString(),
      totalQuantity: 6,
      totalRevenue: "22.40",
      drinks: [
        { rank: 1, drinkId: beer.id, name: "Pivo", category: "Pivo", active: true, quantity: 5, revenue: "15.90", share: 0.8333 },
        { rank: 2, drinkId: mojito.id, name: "Mojito", category: "Koktajl", active: true, quantity: 1, revenue: "6.50", share: 0.1667 },
      ],
    });
  });

  it("upošteva samo zaključena naročila, zaključena v obdobju (from vključno, to izključno)", async () => {
    const drink = await createDrink();
    await orderWith([{ drinkId: drink.id, quantity: 1, unitPrice: 3 }], { completedAt: FROM });
    await orderWith([{ drinkId: drink.id, quantity: 10, unitPrice: 3 }], { completedAt: TO });
    await orderWith([{ drinkId: drink.id, quantity: 20, unitPrice: 3 }], { completedAt: new Date("2026-12-15T23:59:59Z") });
    await orderWith([{ drinkId: drink.id, quantity: 30, unitPrice: 3 }], { status: "OPEN" });
    await orderWith([{ drinkId: drink.id, quantity: 40, unitPrice: 3 }], { status: "CANCELLED" });
    const agent = await managerAgent();

    const res = await agent.get(url());

    expect(res.body.totalQuantity).toBe(1);
    expect(res.body.drinks).toEqual([expect.objectContaining({ drinkId: drink.id, quantity: 1, revenue: "3.00" })]);
  });

  it("pri enaki količini razvrsti po prihodku, nato po imenu", async () => {
    const a = await createDrink({ name: "Ananas" });
    const b = await createDrink({ name: "Borovnica" });
    const c = await createDrink({ name: "Cedevita" });
    await orderWith([
      { drinkId: a.id, quantity: 2, unitPrice: 3 },
      { drinkId: b.id, quantity: 2, unitPrice: 3 },
      { drinkId: c.id, quantity: 2, unitPrice: 4 },
    ]);
    const agent = await managerAgent();

    const res = await agent.get(url());

    expect(res.body.drinks.map((d: { name: string }) => d.name)).toEqual(["Cedevita", "Ananas", "Borovnica"]);
    expect(res.body.drinks.map((d: { rank: number }) => d.rank)).toEqual([1, 2, 3]);
  });

  it("vsota deležev je 1", async () => {
    const drinks = await Promise.all([1, 2, 3].map((n) => createDrink({ name: `Pijača ${n}` })));
    await orderWith(drinks.map((d, i) => ({ drinkId: d.id, quantity: i + 1, unitPrice: 3 })));
    const agent = await managerAgent();

    const res = await agent.get(url());

    const sum = res.body.drinks.reduce((s: number, d: { share: number }) => s + d.share, 0);
    expect(sum).toBeCloseTo(1, 3);
  });

  it("deaktivirana pijača ostane v razvrstitvi, neprodana ni prikazana", async () => {
    const sold = await createDrink({ name: "Umaknjena" });
    await createDrink({ name: "Neprodana" });
    await orderWith([{ drinkId: sold.id, quantity: 1, unitPrice: 3 }]);
    await prisma.drink.update({ where: { id: sold.id }, data: { active: false } });
    const agent = await managerAgent();

    const res = await agent.get(url());

    expect(res.body.drinks).toEqual([expect.objectContaining({ name: "Umaknjena", active: false })]);
  });

  it("obdobje brez prodaje vrne prazen seznam in ničle", async () => {
    const agent = await managerAgent();

    const res = await agent.get(url());

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ totalQuantity: 0, totalRevenue: "0.00", drinks: [] });
  });

  it("brez seje vrne 401", async () => {
    expect((await request(app).get(url())).status).toBe(401);
  });

  it("natakar dobi 403", async () => {
    const waiter = await createUser({ role: "WAITER" });
    const { agent } = await loginAs(app, waiter);

    expect((await agent.get(url())).status).toBe(403);
  });

  it.each([
    ["manjkajoč konec", `from=${FROM.toISOString()}`],
    ["manjkajoč začetek", `to=${TO.toISOString()}`],
    ["neveljaven datum", `from=abc&to=${TO.toISOString()}`],
    ["začetek po koncu", `from=${TO.toISOString()}&to=${FROM.toISOString()}`],
    ["enaka začetek in konec", `from=${FROM.toISOString()}&to=${FROM.toISOString()}`],
    ["daljše od 366 dni", `from=2025-01-01T00:00:00Z&to=2026-01-03T00:00:00Z`],
  ])("zavrne neveljavno obdobje: %s", async (_label, query) => {
    const agent = await managerAgent();

    const res = await agent.get(`/api/stats/top-drinks?${query}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Neveljavni podatki");
  });
});
