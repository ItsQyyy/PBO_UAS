import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const rupiah = (n) => "Rp " + Math.round(Number(n) || 0).toLocaleString("id-ID");

const SORTS = [
  { key: "hari", label: "Paling dekat kedaluwarsa" },
  { key: "persen", label: "Diskon terbesar" },
  { key: "nama", label: "Nama produk" },
];

export default function DiscountPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("hari");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/discounts");
      setRows(response.data.data || []);
    } catch (err) {
      console.error("Gagal memuat data diskon:", err);
      setError(
        err.response?.data?.message ||
          "Gagal mengambil data diskon. Pastikan backend berjalan."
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
      rows.map((r) => {
        const price = Number(r.selling_price);
        const disc = Number(r.discount_amount);
        return {
          ...r,
          price,
          disc,
          final: Number(r.final_price),
          qty: Number(r.quantity),
          days: Number(r.days_until_expiry),
          percent: price > 0 ? (disc / price) * 100 : 0,
        };
      }),
    [rows]
  );

  const visible = useMemo(() => {
    const list = items.filter((i) =>
      i.product_name.toLowerCase().includes(query.trim().toLowerCase())
    );
    const by = {
      hari: (a, b) => a.days - b.days,
      persen: (a, b) => b.percent - a.percent,
      nama: (a, b) => a.product_name.localeCompare(b.product_name),
    }[sort];
    return [...list].sort(by);
  }, [items, query, sort]);

  const maxPercent = items.reduce((m, i) => Math.max(m, i.percent), 0);
  const totalPotongan = items.reduce((s, i) => s + i.disc * i.qty, 0);
  const nilaiStok = items.reduce((s, i) => s + i.final * i.qty, 0);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-5 text-slate-900 sm:px-8 sm:py-7">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Perhitungan Diskon</h1>
          <p className="mt-1 text-sm text-slate-500">
            Diskon dinamis berdasarkan sisa hari sebelum kedaluwarsa.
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
        <Kpi label="Batch berdiskon" value={items.length} hint="Belum kedaluwarsa, stok tersedia" />
        <Kpi label="Diskon tertinggi" value={maxPercent.toFixed(0) + "%"} hint="Dari semua batch aktif" />
        <Kpi label="Total potongan" value={rupiah(totalPotongan)} hint={"Nilai stok jadi " + rupiah(nilaiStok)} />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari produk…"
            className="min-w-[220px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus-visible:outline-2 focus-visible:outline-green-600"
          />
          <label className="flex items-center gap-2 text-[13px] text-slate-500">
            Urutkan
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-green-600"
            >
              {SORTS.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-[13px] font-semibold text-slate-500">
                <th className="px-5 py-3.5">Produk</th>
                <th className="px-5 py-3.5 text-right">Jumlah</th>
                <th className="px-5 py-3.5 text-right">Harga awal</th>
                <th className="px-5 py-3.5 text-right">Sisa hari</th>
                <th className="px-5 py-3.5">Potongan</th>
                <th className="px-5 py-3.5 text-right">Harga akhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((i) => (
                <tr key={i.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4 font-semibold">{i.product_name}</td>
                  <td className="px-5 py-4 text-right tabular-nums">{i.qty}</td>
                  <td className="px-5 py-4 text-right tabular-nums text-slate-500 line-through decoration-slate-300">
                    {rupiah(i.price)}
                  </td>
                  <td className="px-5 py-4 text-right tabular-nums">{i.days} hari</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums">{rupiah(i.disc)}</span>
                      <span
                        className={
                          "rounded-full px-2.5 py-0.5 text-xs font-semibold " +
                          (i.percent >= 15
                            ? "bg-red-50 text-red-600"
                            : i.percent >= 10
                            ? "bg-amber-50 text-amber-600"
                            : "bg-green-50 text-green-700")
                        }
                      >
                        {i.percent.toFixed(0)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right font-semibold tabular-nums text-green-700">
                    {rupiah(i.final)}
                  </td>
                </tr>
              ))}
              {!loading && visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-9 text-center text-slate-500">
                    Tidak ada batch yang cocok. Ubah kata kunci pencarian.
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

function Kpi({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-[18px] py-4">
      <small className="block text-[13px] text-slate-500">{label}</small>
      <strong className="block text-[26px] font-bold leading-tight">{value}</strong>
      <em className="text-xs not-italic text-slate-500">{hint}</em>
    </div>
  );
}
