import { useEffect, useState } from "react";
import {
    Package,
    Boxes,
    CalendarClock,
    TrendingDown,
    RefreshCw,
    Search
} from "lucide-react";

import api from "../services/api";
import StatCard from "../components/Statcard";

const formatRupiah = (value) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(Number(value) || 0);

const STATUS_FILTERS = [
    { key: "semua", label: "Semua" },
    { key: "kedaluwarsa", label: "Kedaluwarsa" },
    { key: "kritis", label: "Kritis" },
    { key: "mendekati", label: "Mendekati" },
    { key: "aman", label: "Aman" }
];

// Batas hari sama dengan ExpirationService di backend (3 dan 7 hari)
const getBatchStatus = (days) => {
    if (days < 0) {
        return { key: "kedaluwarsa", label: "Kedaluwarsa", className: "bg-gray-100 text-gray-600" };
    }
    if (days <= 3) {
        return { key: "kritis", label: "Kritis", className: "bg-red-100 text-red-700" };
    }
    if (days <= 7) {
        return { key: "mendekati", label: "Mendekati", className: "bg-orange-100 text-orange-700" };
    }
    return { key: "aman", label: "Aman", className: "bg-green-100 text-green-700" };
};

export default function Dashboard() {
    const [products, setProducts] = useState([]);
    const [batches, setBatches] = useState([]);
    const [expirations, setExpirations] = useState([]);
    const [totalLoss, setTotalLoss] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [statusFilter, setStatusFilter] = useState("semua");
    const [search, setSearch] = useState("");

    const fetchDashboard = async () => {
        setLoading(true);
        setError("");

        try {
            const results = await Promise.all([
                api.get("/products"),
                api.get("/inventory-batches"),
                api.get("/expiration"),
                api.get("/losses")
            ]);

            setProducts(results[0].data.data || []);
            setBatches(results[1].data.data || []);
            setExpirations(results[2].data.data || []);
            setTotalLoss(results[3].data.total_potential_loss || 0);

        } catch (err) {
            console.error("Dashboard API Error:", err);
            setError(
                "Gagal mengambil data. Pastikan backend Express sedang berjalan."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    const totalStock = products.reduce(
        (total, product) =>
            total + Number(product.current_stock || 0),
        0
    );

    const criticalExpirations = expirations.filter(
        (item) =>
            item.expiration_status === "Kritis" ||
            item.expiration_status === "Mendekati Kedaluwarsa"
    ).length;

    const batchesWithStatus = batches.map((batch) => ({
        ...batch,
        status: getBatchStatus(Number(batch.days_until_expiry))
    }));

    const statusCounts = batchesWithStatus.reduce(
        (counts, batch) => ({
            ...counts,
            [batch.status.key]: (counts[batch.status.key] || 0) + 1
        }),
        { semua: batchesWithStatus.length }
    );

    const filteredBatches = batchesWithStatus
        .filter(
            (batch) =>
                (statusFilter === "semua" ||
                    batch.status.key === statusFilter) &&
                String(batch.product_name || "")
                    .toLowerCase()
                    .includes(search.trim().toLowerCase())
        )
        .sort(
            (a, b) =>
                new Date(a.expiry_date) - new Date(b.expiry_date)
        );

    // Tampilkan 5 batch terdekat dari hasil filter
    const recentBatches = filteredBatches.slice(0, 5);

    if (loading) {
        return (
            <div className="p-8 text-center text-gray-500">
                Memuat data FoodStock...
            </div>
        );
    }

    return (
        <div className="space-y-8 p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">
                        Selamat Datang di FoodStock
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Pantau kondisi inventaris makanan kamu.
                    </p>
                </div>

                <button
                    onClick={fetchDashboard}
                    className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white hover:bg-green-700"
                >
                    <RefreshCw size={17} />
                    Refresh Data
                </button>
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    title="Total Produk"
                    value={products.length}
                    description="Jumlah produk terdaftar"
                    icon={Package}
                    color="green"
                />

                <StatCard
                    title="Total Stok Tersedia"
                    value={totalStock}
                    description="Akumulasi stok produk yang belum kedaluwarsa"
                    icon={Boxes}
                    color="blue"
                />

                <StatCard
                    title="Perlu Perhatian"
                    value={criticalExpirations}
                    description="Batch kritis atau mendekati kedaluwarsa"
                    icon={CalendarClock}
                    color="orange"
                />

                <StatCard
                    title="Potensi Kerugian"
                    value={formatRupiah(totalLoss)}
                    description="Nilai stok yang sudah kedaluwarsa"
                    icon={TrendingDown}
                    color="red"
                />
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">
                            Batch Stok
                        </h3>
                        <p className="text-sm text-gray-500">
                            Batch dengan tanggal kedaluwarsa terdekat
                        </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3">
                        <Search size={17} className="text-gray-400" />

                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari produk..."
                            className="w-40 py-2 text-sm outline-none"
                        />
                    </div>
                </div>

                <div className="mb-5 flex flex-wrap gap-2" role="tablist">
                    {STATUS_FILTERS.map((filter) => (
                        <button
                            key={filter.key}
                            role="tab"
                            aria-selected={statusFilter === filter.key}
                            onClick={() => setStatusFilter(filter.key)}
                            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                                statusFilter === filter.key
                                    ? "bg-green-600 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            {filter.label}
                            <span className="ml-1.5 opacity-75">
                                {statusCounts[filter.key] || 0}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                        <thead>
                            <tr className="border-b border-gray-100 text-gray-500">
                                <th className="px-4 py-3">Produk</th>
                                <th className="px-4 py-3">Jumlah</th>
                                <th className="px-4 py-3">Tanggal Kedaluwarsa</th>
                                <th className="px-4 py-3">Sisa Hari</th>
                                <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            {recentBatches.map((batch) => {
                                const days = Number(batch.days_until_expiry);

                                const status = batch.status.label;
                                const statusColor = batch.status.className;

                                return (
                                    <tr
                                        key={batch.id}
                                        className="border-b border-gray-50 last:border-0"
                                    >
                                        <td className="px-4 py-4 font-medium text-gray-800">
                                            {batch.product_name}
                                        </td>
                                        <td className="px-4 py-4 text-gray-600">
                                            {batch.quantity}
                                        </td>
                                        <td className="px-4 py-4 text-gray-600">
                                            {new Date(batch.expiry_date).toLocaleDateString("id-ID")}
                                        </td>
                                        <td className="px-4 py-4 text-gray-600">
                                            {days < 0
                                                ? `${Math.abs(days)} hari lewat`
                                                : `${days} hari`}
                                        </td>
                                        <td className="px-4 py-4">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor}`}>
                                                {status}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}

                            {recentBatches.length === 0 && (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="px-4 py-8 text-center text-gray-400"
                                    >
                                        {batches.length === 0
                                            ? "Belum ada data batch stok."
                                            : "Tidak ada batch yang cocok dengan filter."}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}