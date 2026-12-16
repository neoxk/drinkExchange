import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { topDrinks } from "../services/stats.js";

export const statsRouter = Router();

statsRouter.use(requireAuth, requireRole("MANAGER"));

const MAX_PERIOD_MS = 366 * 24 * 60 * 60 * 1000;

// Meje obdobja določi odjemalec v svojem časovnem pasu: from vključno, to izključno.
const periodQuery = z
  .object({
    from: z.coerce.date({ error: "Neveljaven začetek obdobja" }),
    to: z.coerce.date({ error: "Neveljaven konec obdobja" }),
  })
  .refine((p) => p.from < p.to, { message: "Začetek obdobja mora biti pred koncem", path: ["to"] })
  .refine((p) => p.to.getTime() - p.from.getTime() <= MAX_PERIOD_MS, {
    message: "Obdobje je lahko dolgo največ 366 dni",
    path: ["to"],
  });

statsRouter.get("/top-drinks", async (req, res) => {
  const { from, to } = periodQuery.parse(req.query);
  res.json(await topDrinks(from, to));
});
