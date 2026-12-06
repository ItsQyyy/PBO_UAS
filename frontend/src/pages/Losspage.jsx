import { useEffect, useMemo, useState } from "react";
import api from "../services/api";


const rupiah = (n) => "Rp " + Math.round(Number(n) || 0).toLocaleString("id-ID");

const fmtDate = (value) => {
  if (!value) return "-";
  const [y, m, d] = String(value).split("T")[0].split("-");
  if (!y || !m || !d) return "-";
  return new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function LossPage() {
  const [rows, setRows] = useState([]);
  const [serverTotal, setServerTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/losses");
      const body = response.data;
      setRows(Array.isArray(body.data) ? body.data : body.data?.items ?? []);
      setServerTotal(
        body.total_potential_loss ?? null
      );
    } catch (err) {
      console.error("Gagal memuat data kerugian:", err);
      setError(
        err.response?.data?.message ||
          "Gagal mengambil data potensi kerugian. Pastikan backend berjalan."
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
        .map((r) => {
          const qty = Number(r.quantity);
          const buy = Number(r.purchase_price);
          return {
            ...r,
            qty,
            buy,
            loss: r.potential_loss != null ? Number(r.potential_loss) : qty * buy,
          };
        })
        .sort((a, b) => b.loss - a.loss),
    [rows]
  );

  const visible = items.filter((i) =>
    String(i.product_name ?? "").toLowerCase().includes(query.trim().toLowerCase())
  );

  const total =
    serverTotal != null ? Number(serverTotal) : items.reduce((s, i) => s + i.loss, 0);
  const totalUnits = items.reduce((s, i) => s + i.qty, 0);
  const worst = items[0];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-5 text-slate-900 sm:px-8 sm:py-7">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Potensi Kerugian</h1>
          <p className="mt-1 text-sm text-slate-500">
            Nilai modal stok yang tidak sempat terjual sebelum kedaluwarsa.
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

      <section className="mb-5 grid grid-cols-1 gap-3.5 md:grid-cols-3">
        <div className="rounded-2xl border border-red-100 bg-red-50/60 px-5 py-4 md:col-span-1">
          <small className="block text-[13px] text-slate-500">Total potensi kerugian</small>
          <strong className="block text-[30px] font-bold leading-tight text-red-600">
            {rupiah(total)}
          </strong>
          <em className="text-xs not-italic text-slate-500">
            {items.length} batch terdampak
          </em>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
          <small className="block text-[13px] text-slate-500">Unit tidak terjual</small>
          <strong className="block text-[30px] font-bold leading-tight">
            {totalUnits.toLocaleString("id-ID")}
          </strong>
          <em className="text-xs not-italic text-slate-500">Jumlah stok pada batch terdampak</em>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
          <small className="block text-[13px] text-slate-500">Kerugian terbesar</small>
          <strong className="block truncate text-[22px] font-bold leading-tight">
            {worst ? worst.product_name : "-"}
          </strong>
          <em className="text-xs not-italic text-slate-500">
            {worst ? rupiah(worst.loss) : "Belum ada data"}
          </em>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold">Rincian per batch</h2>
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
                <th className="px-5 py-3.5 text-right">Harga beli</th>
                <th className="px-5 py-3.5">Tanggal kedaluwarsa</th>
                <th className="px-5 py-3.5 text-right">Potensi kerugian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((i, idx) => (
                <tr key={i.id ?? idx} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4 font-semibold">{i.product_name}</td>
                  <td className="px-5 py-4 text-right tabular-nums">{i.qty}</td>
                  <td className="px-5 py-4 text-right tabular-nums text-slate-600">{rupiah(i.buy)}</td>
                  <td className="px-5 py-4">{fmtDate(i.expiry_date)}</td>
                  <td className="px-5 py-4 text-right font-semibold tabular-nums text-red-600">
                    {rupiah(i.loss)}
                  </td>
                </tr>
              ))}
              {!loading && visible.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    {items.length === 0
                      ? "Belum ada kerugian. Batch yang sudah kedaluwarsa dan masih bersisa akan muncul di sini."
                      : "Tidak ada batch yang cocok dengan pencarian."}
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
