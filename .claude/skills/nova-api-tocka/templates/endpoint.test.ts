// Predloga za integracijski test nove končne točke. Kopiraj v backend/test/<domena>.test.ts
// in zamenjaj /api/primer, vloge in pričakovane vrednosti.
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDrink, createUser, loginAs, resetDb } from "./helpers.js";

const app = createApp();

async function managerAgent() {
  const manager = await createUser({ role: "MANAGER" });
  return (await loginAs(app, manager)).agent;
}

describe("GET /api/primer", () => {
  beforeEach(resetDb);

  it("upravitelj dobi pričakovane podatke", async () => {
    const drink = await createDrink({ name: "Pivo" });
    const agent = await managerAgent();

    const res = await agent.get("/api/primer");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([expect.objectContaining({ drinkId: drink.id })]);
  });

  it("brez seje vrne 401", async () => {
    expect((await request(app).get("/api/primer")).status).toBe(401);
  });

  it("natakar dobi 403", async () => {
    const waiter = await createUser({ role: "WAITER" });
    const { agent } = await loginAs(app, waiter);

    expect((await agent.get("/api/primer")).status).toBe(403);
  });

  it.each(["abc", "2026-13-40"])("zavrne neveljaven parameter %s", async (value) => {
    const agent = await managerAgent();

    expect((await agent.get(`/api/primer?from=${value}`)).status).toBe(400);
  });
});
