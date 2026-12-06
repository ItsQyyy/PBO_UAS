import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const FIELDS = {
  name: ["product_name", "name", "product"],
  available: ["current_stock", "available_stock", "total_stock", "stock", "stok_tersedia", "quantity"],
  expired: ["expired_stock", "expired_quantity", "stok_kedaluwarsa"],
  minimum: ["minimum_stock", "min_stock", "stok_minimum"],
  amount: ["restock_needed", "restock_quantity", "restock_amount", "recommended_quantity", "jumlah_restock"],
  text: ["recommendation", "restock_recommendation", "rekomendasi"],
};

const pick = (row, keys) => {
  for (const k of keys) if (row[k] !== undefined && row[k] !== null) return row[k];
  return undefined;
};

const FILTERS = [
  { key: "semua", label: "Semua" },
  { key: "perlu", label: "Perlu restock" },
  { key: "aman", label: "Aman" },
];

export default function RestockPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("semua");
  const [query, setQuery] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/restock");
      setRows(response.data.data || []);
    } catch (err) {
      console.error("Gagal memuat rekomendasi restock:", err);
      setError(
        err.response?.data?.message ||
          "Gagal mengambil rekomendasi restock. Pastikan backend berjalan."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const items = useMemo(
    () =>
      rows.map((r, idx) => {
        const amount = Number(pick(r, FIELDS.amount) ?? 0);
        const text = String(pick(r, FIELDS.text) ?? (amount > 0 ? "Perlu Restock" : "Stok Aman"));
        const available = Number(pick(r, FIELDS.available) ?? 0);
        const expired = Number(pick(r, FIELDS.expired) ?? 0);
        const minimum = Number(pick(r, FIELDS.minimum) ?? 0);
        return {
          id: r.id ?? r.product_id ?? idx,
          name: pick(r, FIELDS.name) ?? "-",
          unit: r.unit ?? "",
          available,
          expired,
          minimum,
          amount,
          text,
          need: amount > 0 || !/aman/i.test(text),
        };
      }),
    [rows]
  );

  const visible = items.filter(
    (i) =>
      (filter === "semua" || (filter === "perlu" ? i.need : !i.need)) &&
      String(i.name).toLowerCase().includes(query.trim().toLowerCase())
  );

  const needCount = items.filter((i) => i.need).length;
  const totalExpired = items.reduce((s, i) => s + i.expired, 0);
  const counts = { semua: items.length, perlu: needCount, aman: items.length - needCount };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-5 text-slate-900 sm:px-8 sm:py-7">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Rekomendasi Restock</h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau produk yang stok layak jualnya di bawah batas minimum.
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-green-600/25 transition hover:bg-green-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:cursor-wait disabled:opacity-70"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={loading ? "animate-spin motion-reduce:animate-none" : ""}>
            <path d="M21 12a9 9 0 1 1-3-6.7" />
            <path d="M21 3v6h-6" />
          </svg>
          {loading ? "Memuat…" : "Refresh data"}
        </button>
      </header>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <Kpi label="Produk dipantau" value={items.length} hint="Semua produk aktif" />
        <Kpi
          label="Perlu restock"
          value={needCount}
          hint={needCount ? "Segera lakukan pembelian" : "Semua stok masih aman"}
          accent={needCount ? "text-red-600" : "text-green-700"}
        />
        <Kpi
          label="Stok kedaluwarsa"
          value={totalExpired.toLocaleString("id-ID")}
          hint="Tidak dihitung sebagai stok layak jual"
          accent={totalExpired ? "text-amber-600" : "text-slate-900"}
        />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1" role="tablist">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={
                  "rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition focus-visible:outline-2 focus-visible:outline-green-600 " +
                  (filter === f.key ? "bg-white text-slate-900 shadow" : "text-slate-500 hover:text-slate-700")
                }
              >
                {f.label} <span className="ml-1 font-medium opacity-70">{counts[f.key]}</span>
              </button>
            ))}
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari produk…"
            className="min-w-[220px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus-visible:outline-2 focus-visible:outline-green-600"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-[13px] font-semibold text-slate-500">
                <th className="px-5 py-3.5">Produk</th>
                <th className="px-5 py-3.5">Stok tersedia</th>
                <th className="px-5 py-3.5 text-right">Stok kedaluwarsa</th>
                <th className="px-5 py-3.5 text-right">Stok minimum</th>
                <th className="px-5 py-3.5">Rekomendasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((i) => {
                const pct = i.minimum > 0 ? Math.min(100, (i.available / (i.minimum * 3)) * 100) : 100;
                return (
                  <tr key={i.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-semibold">{i.name}</td>
                    <td className="px-5 py-4">
                      <div className="flex min-w-[120px] flex-col gap-1.5">
                        <b className="font-semibold tabular-nums">
                          {i.available}
                          {i.unit && <span className="ml-1 font-normal text-slate-400">{i.unit}</span>}
                        </b>
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={"h-full rounded-full " + (i.need ? "bg-red-500" : "bg-green-500")}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums">
                      {i.expired > 0 ? (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-600">
                          {i.expired}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums text-slate-600">{i.minimum}</td>
                    <td className="px-5 py-4">
                      <span
                        className={
                          "inline-block rounded-full px-3 py-1 text-xs font-semibold " +
                          (i.need ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700")
                        }
                      >
                        {i.text}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {!loading && visible.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    Tidak ada produk yang cocok. Ubah filter atau kata kunci pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className="border-t border-slate-200 px-5 py-3.5 text-[13px] text-slate-500">
          Menampilkan {visible.length} dari {items.length} data.
        </footer>
      </section>
    </div>
  );
}

function Kpi({ label, value, hint, accent = "text-slate-900" }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-[18px] py-4">
      <small className="block text-[13px] text-slate-500">{label}</small>
      <strong className={"block text-[28px] font-bold leading-tight " + accent}>{value}</strong>
      <em className="text-xs not-italic text-slate-500">{hint}</em>
    </div>
  );
}