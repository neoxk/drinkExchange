import { useEffect, useMemo, useState } from "react";
import { FieldErrors } from "../components/FieldErrors";
import { api, formatEur } from "../lib/api";
import type { TopDrinksReport } from "../lib/types";

type Period = "today" | "week" | "custom";

const formatShare = (share: number) =>
  new Intl.NumberFormat("sl-SI", { style: "percent", maximumFractionDigits: 1 }).format(share);

/** Lokalni datum kot LLLL-MM-DD (vrednost za <input type="date">). */
function localDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Od začetka lokalnega dne `first` do začetka dne po `last` (oba dneva vključno) kot ISO časa. */
function daysRange(first: string, last: string) {
  const from = new Date(`${first}T00:00:00`);
  const to = new Date(`${last}T00:00:00`);
  to.setDate(to.getDate() + 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

export function TopDrinksPage() {
  const today = localDate(new Date());
  const [period, setPeriod] = useState<Period>("today");
  const [custom, setCustom] = useState({ from: today, to: today });
  // Rezultat si zapomni poizvedbo, za katero je bil naložen – tako vemo, kdaj se nalaga nov.
  const [result, setResult] = useState<{ query: string; report?: TopDrinksReport; error?: unknown } | null>(null);

  const query = useMemo(() => {
    let range;
    if (period === "today") range = daysRange(today, today);
    else if (period === "week") {
      const first = new Date();
      first.setDate(first.getDate() - 6);
      range = daysRange(localDate(first), today);
    } else {
      if (!custom.from || !custom.to) return null;
      range = daysRange(custom.from, custom.to);
    }
    return new URLSearchParams(range).toString();
  }, [period, custom, today]);

  useEffect(() => {
    if (!query) return;
    api<TopDrinksReport>(`/stats/top-drinks?${query}`).then(
      (report) => setResult({ query, report }),
      (error) => setResult({ query, error }),
    );
  }, [query]);

  const current = result?.query === query ? result : null;
  const report = current?.report;

  return (
    <>
      <div className="card form-grid">
        <label>
          Obdobje
          <select value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
            <option value="today">danes</option>
            <option value="week">zadnjih 7 dni</option>
            <option value="custom">poljubno</option>
          </select>
        </label>
        {period === "custom" && (
          <>
            <label>
              Od
              <input type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} />
            </label>
            <label>
              Do
              <input type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} />
            </label>
          </>
        )}
      </div>
      {!query && <p className="muted">Izberi začetni in končni datum.</p>}
      {query && !current && <p className="muted">Nalaganje …</p>}
      <FieldErrors error={current?.error} />
      {report && (
        <p className="muted">
          Prodanih {report.totalQuantity} enot · prihodek {formatEur(report.totalRevenue)}
        </p>
      )}
      {report && report.drinks.length === 0 && <p>V izbranem obdobju ni zaključenih naročil.</p>}
      {report && report.drinks.length > 0 && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th className="num">#</th>
                <th>Pijača</th>
                <th>Kategorija</th>
                <th className="num">Količina</th>
                <th className="num">Prihodek</th>
                <th className="num">Delež</th>
              </tr>
            </thead>
            <tbody>
              {report.drinks.map((d) => (
                <tr key={d.drinkId}>
                  <td className="num">{d.rank}</td>
                  <td>
                    {d.name} {!d.active && <span className="badge">neaktivna</span>}
                  </td>
                  <td>{d.category}</td>
                  <td className="num">{d.quantity}</td>
                  <td className="num">{formatEur(d.revenue)}</td>
                  <td className="num">{formatShare(d.share)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
