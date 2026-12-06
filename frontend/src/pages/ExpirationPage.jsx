import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const TONE = {
  kritis: { badge: "bg-red-50 text-red-600", bar: "bg-red-500", dot: "bg-red-500" },
  waspada: { badge: "bg-amber-50 text-amber-600", bar: "bg-amber-500", dot: "bg-amber-500" },
  kedaluwarsa: { badge: "bg-red-100 text-red-700", bar: "bg-red-700", dot: "bg-red-700" },
  aman: { badge: "bg-green-50 text-green-700", bar: "bg-green-500", dot: "bg-green-500" },
  netral: { badge: "bg-slate-100 text-slate-600", bar: "bg-slate-400", dot: "bg-slate-400" },
};
// Teks dari ExpirationService -> kunci tampilan
const STATUS_KEY = {
  kedaluwarsa: "kedaluwarsa",
  kritis: "kritis",
  "mendekati kedaluwarsa": "waspada",
  aman: "aman",
};
const tone = (key) => TONE[key] ?? TONE.netral;

const FILTERS = [
  { key: "semua", label: "Semua" },
  { key: "kedaluwarsa", label: "Kedaluwarsa" },
  { key: "kritis", label: "Kritis" },
  { key: "waspada", label: "Mendekati" },
  { key: "aman", label: "Aman" },
];

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default function ExpirationPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("semua");
  const [query, setQuery] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/expiration");
      setRows(response.data.data || []);
    } catch (err) {
      console.error("Gagal memuat data kedaluwarsa:", err);
      setError(
        err.response?.data?.message ||
          "Gagal mengambil data kedaluwarsa. Pastikan backend berjalan."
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
      rows
        .map((r) => ({
          ...r,
          days: Number(r.days_until_expiry),
          statusKey: (() => {
            const t = String(r.expiration_status ?? "").toLowerCase();
            return STATUS_KEY[t] ?? t;
          })(),
        }))
        .sort((a, b) => a.days - b.days),
    [rows]
  );

  const counts = useMemo(() => {
    const c = { semua: items.length, kedaluwarsa: 0, kritis: 0, waspada: 0, aman: 0 };
    items.forEach((i) => {
      c[i.statusKey] = (c[i.statusKey] ?? 0) + 1;
    });
    return c;
  }, [items]);

  const visible = items.filter(
    (i) =>
      (filter === "semua" || i.statusKey === filter) &&
      i.product_name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-5 text-slate-900 sm:px-8 sm:py-7">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pemantauan Kedaluwarsa</h1>
          <p className="mt-1 text-sm text-slate-500">
            Batch produk diurutkan dari yang paling dekat kedaluwarsa.
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-green-600/25 transition hover:bg-green-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:cursor-wait disabled:opacity-70"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={loading ? "animate-spin motion-reduce:animate-none" : ""}
          >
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

      <section className="mb-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Kpi tone="kedaluwarsa" label="Kedaluwarsa" value={counts.kedaluwarsa} hint="Sudah lewat tanggalnya" />
        <Kpi tone="kritis" label="Kritis" value={counts.kritis} hint="Sisa 0–3 hari" />
        <Kpi tone="waspada" label="Mendekati kedaluwarsa" value={counts.waspada} hint="Sisa 4–7 hari" />
        <Kpi tone="aman" label="Aman" value={counts.aman} hint="Sisa lebih dari 7 hari" />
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
                  (filter === f.key
                    ? "bg-white text-slate-900 shadow"
                    : "text-slate-500 hover:text-slate-700")
                }
              >
                {f.label} <span className="ml-1 font-medium opacity-70">{counts[f.key] ?? 0}</span>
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
                <th className="px-5 py-3.5 text-right">Jumlah</th>
                <th className="px-5 py-3.5">Tanggal kedaluwarsa</th>
                <th className="px-5 py-3.5">Sisa hari</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Prioritas penjualan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((i) => (
                <tr key={i.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4 font-semibold">{i.product_name}</td>
                  <td className="px-5 py-4 text-right tabular-nums">
                    {i.quantity}
                    {Number(i.quantity) === 0 && (
                      <span className="ml-2 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">
                        habis
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4">{fmtDate(i.expiry_date)}</td>
                  <td className="px-5 py-4">
                    <div className="flex min-w-[110px] flex-col gap-1.5">
                      <b className="font-semibold">
                        {i.days < 0 ? "Sudah lewat" : `${i.days} hari`}
                      </b>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={"h-full rounded-full " + tone(i.statusKey).bar}
                          style={{ width: `${Math.max(6, 100 - Math.min(Math.max(i.days, 0), 30) * (100 / 30))}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className={"inline-block rounded-full px-3 py-1 text-xs font-semibold " + tone(i.statusKey).badge}>
                      {i.expiration_status ?? "-"}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={
                        "inline-block rounded-full px-3 py-1 text-xs font-semibold " +
                        (i.statusKey === "aman" ? "bg-slate-100 text-slate-500" : tone(i.statusKey).badge)
                      }
                    >
                      {i.sales_priority ?? "-"}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-9 text-center text-slate-500">
                    Tidak ada batch yang cocok. Ubah filter atau kata kunci pencarian.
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

function Kpi({ tone: t, label, value, hint }) {
  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white px-[18px] py-4">
      <span className={"h-11 w-2.5 flex-none rounded-full " + tone(t).dot} />
      <div>
        <small className="block text-[13px] text-slate-500">{label}</small>
        <strong className="block text-[28px] font-bold leading-tight">{value}</strong>
        <em className="text-xs not-italic text-slate-500">{hint}</em>
      </div>
    </div>
  );
}
