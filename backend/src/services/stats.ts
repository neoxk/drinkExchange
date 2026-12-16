import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";
import { Money, money } from "../lib/money.js";

interface TopDrinkRow {
  id: string;
  name: string;
  category: string;
  active: boolean;
  quantity: number;
  revenue: Prisma.Decimal;
}

/**
 * Razvrstitev pijač po prodani količini v obdobju [from, to) (ADR-0010).
 * Šteje samo zaključena naročila po času zaključka; prihodek je po zaklenjenih cenah postavk,
 * delež je delež prodane količine. Pri enaki količini odloča prihodek, nato ime.
 */
export async function topDrinks(from: Date, to: Date) {
  const rows = await prisma.$queryRaw<TopDrinkRow[]>(Prisma.sql`
    SELECT d.id, d.name, d.category, d.active,
           SUM(oi.quantity)::int AS quantity,
           SUM(oi.quantity * oi.unit_price) AS revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    JOIN drinks d ON d.id = oi.drink_id
    WHERE o.status = 'COMPLETED' AND o.completed_at >= ${from} AND o.completed_at < ${to}
    GROUP BY d.id
    ORDER BY quantity DESC, revenue DESC, d.name ASC
  `);

  const totalQuantity = rows.reduce((sum, r) => sum + r.quantity, 0);
  const totalRevenue = rows.reduce((sum, r) => sum.plus(r.revenue), new Money(0));

  return {
    from: from.toISOString(),
    to: to.toISOString(),
    totalQuantity,
    totalRevenue: money(totalRevenue),
    drinks: rows.map((r, i) => ({
      rank: i + 1,
      drinkId: r.id,
      name: r.name,
      category: r.category,
      active: r.active,
      quantity: r.quantity,
      revenue: money(r.revenue),
      share: Math.round((r.quantity / totalQuantity) * 10_000) / 10_000,
    })),
  };
}
