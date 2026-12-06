
import { useEffect, useState } from "react";
import {
    Plus,
    Search,
    RefreshCw,
    Package,
    Boxes,
    CalendarDays,
    AlertTriangle,
    X,
    Minus,
    PencilLine
} from "lucide-react";

import api from "../services/api";

const initialForm = {
    product_id: "",
    quantity: "",
    purchase_price: "",
    selling_price: "",
    expiry_date: ""
};

const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100";

const getLocalDate = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const formatCurrency = (value) =>
    Number(value || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    });

const formatDate = (value) => {
    if (!value) return "-";

    const dateString = String(value).split("T")[0];
    const [year, month, day] = dateString.split("-");

    if (!year || !month || !day) return "-";

    return new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
    ).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const getExpiryStatus = (days) => {
    const value = Number(days);

    if (value < 0) {
        return {
            label: "Kedaluwarsa",
            className: "bg-red-100 text-red-700"
        };
    }

    if (value <= 3) {
        return {
            label: "Kritis",
            className: "bg-red-100 text-red-700"
        };
    }

    if (value <= 7) {
        return {
            label: "Segera Kedaluwarsa",
            className: "bg-yellow-100 text-yellow-700"
        };
    }

    return {
        label: "Aman",
        className: "bg-green-100 text-green-700"
    };
};

export default function InventoryPage() {
    const [batches, setBatches] = useState([]);
    const [products, setProducts] = useState([]);

    const [form, setForm] = useState(initialForm);
    const [reduceAmount, setReduceAmount] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [selectedBatch, setSelectedBatch] = useState(null);

    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Mengambil data batch inventaris
    const fetchBatches = async () => {
        try {
            const response = await api.get("/inventory-batches");
            setBatches(response.data.data || []);
        } catch (err) {
            console.error("Inventory Fetch Error:", err);
            setError("Gagal mengambil data inventaris.");
        }
    };

    // Mengambil produk aktif untuk dropdown
    const fetchProducts = async () => {
        try {
            const response = await api.get("/products");

            const activeProducts = (response.data.data || []).filter(
                (product) => Number(product.is_active) === 1
            );

            setProducts(activeProducts);
        } catch (err) {
            console.error("Product Fetch Error:", err);
            setError("Gagal mengambil daftar produk.");
        }
    };

    const loadData = async () => {
        setLoading(true);
        setError("");

        await Promise.all([
            fetchBatches(),
            fetchProducts()
        ]);

        setLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    // Mengelola perubahan input
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Membuka form tambah batch
    const openCreateForm = () => {
        setForm(initialForm);
        setError("");
        setMessage("");
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setForm(initialForm);
    };

    // Menambahkan batch inventaris
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        const quantity = Number(form.quantity);
        const purchasePrice = Number(form.purchase_price);
        const sellingPrice = Number(form.selling_price);

        if (
            !Number.isInteger(quantity) ||
            quantity <= 0 ||
            !Number.isFinite(purchasePrice) ||
            purchasePrice < 0 ||
            !Number.isFinite(sellingPrice) ||
            sellingPrice < 0
        ) {
            setError("Periksa kembali jumlah stok dan harga.");
            return;
        }

        if (!form.expiry_date || form.expiry_date < getLocalDate()) {
            setError("Tanggal kedaluwarsa tidak boleh sebelum hari ini.");
            return;
        }

        try {
            setSaving(true);

            const payload = {
                product_id: Number(form.product_id),
                quantity,
                purchase_price: purchasePrice,
                selling_price: sellingPrice,
                expiry_date: form.expiry_date
            };

            await api.post("/inventory-batches", payload);

            setMessage("Batch inventaris berhasil ditambahkan.");
            closeForm();

            await fetchBatches();

        } catch (err) {
            console.error("Inventory Create Error:", err);

            setError(
                err.response?.data?.message ||
                "Gagal menambahkan batch inventaris."
            );
        } finally {
            setSaving(false);
        }
    };

    // Membuka modal pengurangan stok
    const openReduceForm = (batch) => {
        setSelectedBatch(batch);
        setReduceAmount("");
        setError("");
        setMessage("");
    };

    const closeReduceForm = () => {
        setSelectedBatch(null);
        setReduceAmount("");
    };

    // Mengurangi stok
    const handleReduceStock = async (e) => {
        e.preventDefault();

        if (!selectedBatch) return;

        const amount = Number(reduceAmount);

        if (!Number.isInteger(amount) || amount <= 0) {
            setError("Jumlah pengurangan harus bilangan bulat positif.");
            return;
        }

        if (amount > Number(selectedBatch.quantity)) {
            setError("Jumlah pengurangan melebihi stok yang tersedia.");
            return;
        }

        try {
            setSaving(true);
            setError("");

            await api.patch(
                `/inventory-batches/${selectedBatch.id}/reduce-stock`,
                { amount }
            );

            setMessage("Stok berhasil dikurangi.");
            closeReduceForm();

            await fetchBatches();

        } catch (err) {
            console.error("Reduce Stock Error:", err);

            setError(
                err.response?.data?.message ||
                "Gagal mengurangi stok."
            );
        } finally {
            setSaving(false);
        }
    };

    // Pencarian inventaris
    const filteredBatches = batches.filter((batch) =>
        String(batch.product_name || "")
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    // Statistik inventaris
    const totalQuantity = batches.reduce(
        (total, batch) => total + Number(batch.quantity || 0),
        0
    );

    const expiringBatches = batches.filter((batch) => {
        const days = Number(batch.days_until_expiry);
        return days >= 0 && days <= 7 && Number(batch.quantity) > 0;
    }).length;

    const expiredBatches = batches.filter(
        (batch) =>
            Number(batch.days_until_expiry) < 0 &&
            Number(batch.quantity) > 0
    ).length;

    return (
        <div className="space-y-6 p-8">

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <Boxes size={26} className="text-green-600" />

                        <h2 className="text-2xl font-bold text-gray-800">
                            Manajemen Inventaris
                        </h2>
                    </div>

                    <p className="mt-2 text-sm text-gray-500">
                        Kelola stok produk berdasarkan batch dan tanggal kedaluwarsa.
                    </p>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={loadData}
                        disabled={loading}
                        className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>

                    <button
                        onClick={openCreateForm}
                        className="flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
                    >
                        <Plus size={18} />
                        Tambah Batch
                    </button>
                </div>
            </div>

            {/* Notification */}
            {message && (
                <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    {message}
                </div>
            )}

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Total Batch</p>
                        <Package className="text-blue-500" size={22} />
                    </div>

                    <h3 className="mt-3 text-2xl font-bold text-gray-800">
                        {batches.length}
                    </h3>

                    <p className="mt-1 text-xs text-gray-400">
                        Batch inventaris terdaftar
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Total Stok</p>
                        <Boxes className="text-green-500" size={22} />
                    </div>

                    <h3 className="mt-3 text-2xl font-bold text-gray-800">
                        {totalQuantity.toLocaleString("id-ID")}
                    </h3>

                    <p className="mt-1 text-xs text-gray-400">
                        Total kuantitas seluruh batch
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Segera Kedaluwarsa</p>
                        <CalendarDays className="text-yellow-500" size={22} />
                    </div>

                    <h3 className="mt-3 text-2xl font-bold text-gray-800">
                        {expiringBatches}
                    </h3>

                    <p className="mt-1 text-xs text-gray-400">
                        Batch dengan sisa maksimal 7 hari
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Sudah Kedaluwarsa</p>
                        <AlertTriangle className="text-red-500" size={22} />
                    </div>

                    <h3 className="mt-3 text-2xl font-bold text-gray-800">
                        {expiredBatches}
                    </h3>

                    <p className="mt-1 text-xs text-gray-400">
                        Batch yang perlu ditangani
                    </p>
                </div>

            </div>

            {/* Create Batch Form */}
            {showForm && (
                <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">

                    <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
                        <div>
                            <h3 className="text-lg font-bold text-gray-800">
                                Tambah Batch Inventaris
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                Masukkan informasi stok produk yang baru diterima.
                            </p>
                        </div>

                        <button
                            onClick={closeForm}
                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6 p-6">

                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                            <div className="md:col-span-2">
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Pilih Produk *
                                </label>

                                <select
                                    name="product_id"
                                    required
                                    value={form.product_id}
                                    onChange={handleChange}
                                    className={inputClass}
                                >
                                    <option value="">
                                        Pilih produk aktif
                                    </option>

                                    {products.map((product) => (
                                        <option
                                            key={product.id}
                                            value={product.id}
                                        >
                                            {product.name} - {product.sku || "Tanpa SKU"}
                                        </option>
                                    ))}
                                </select>

                                {products.length === 0 && (
                                    <p className="mt-2 text-xs text-red-500">
                                        Tidak ada produk aktif. Tambahkan atau aktifkan produk terlebih dahulu.
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Jumlah Stok *
                                </label>

                                <input
                                    type="number"
                                    name="quantity"
                                    min="1"
                                    step="1"
                                    required
                                    value={form.quantity}
                                    onChange={handleChange}
                                    placeholder="Contoh: 50"
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Harga Beli (Rp) *
                                </label>

                                <input
                                    type="number"
                                    name="purchase_price"
                                    min="0"
                                    step="0.01"
                                    required
                                    value={form.purchase_price}
                                    onChange={handleChange}
                                    placeholder="Contoh: 8000"
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Harga Jual (Rp) *
                                </label>

                                <input
                                    type="number"
                                    name="selling_price"
                                    min="0"
                                    step="0.01"
                                    required
                                    value={form.selling_price}
                                    onChange={handleChange}
                                    placeholder="Contoh: 12000"
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Tanggal Kedaluwarsa *
                                </label>

                                <input
                                    type="date"
                                    name="expiry_date"
                                    min={getLocalDate()}
                                    required
                                    value={form.expiry_date}
                                    onChange={handleChange}
                                    className={inputClass}
                                />
                            </div>

                        </div>

                        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">
                            <button
                                type="button"
                                onClick={closeForm}
                                disabled={saving}
                                className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                            >
                                Batal
                            </button>

                            <button
                                type="submit"
                                disabled={saving || products.length === 0}
                                className="rounded-xl bg-green-600 px-6 py-3 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? "Menyimpan..." : "Simpan Batch"}
                            </button>
                        </div>

                    </form>
                </div>
            )}

            {/* Reduce Stock Modal */}
            {selectedBatch && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">

                        <div className="flex items-center justify-between border-b border-gray-100 p-5">
                            <div>
                                <h3 className="font-bold text-gray-800">
                                    Kurangi Stok
                                </h3>

                                <p className="mt-1 text-sm text-gray-500">
                                    {selectedBatch.product_name}
                                </p>
                            </div>

                            <button
                                onClick={closeReduceForm}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form
                            onSubmit={handleReduceStock}
                            className="space-y-5 p-5"
                        >
                            <div className="rounded-xl bg-gray-50 p-4">
                                <p className="text-xs text-gray-500">
                                    Stok tersedia
                                </p>

                                <p className="mt-1 text-2xl font-bold text-gray-800">
                                    {Number(selectedBatch.quantity).toLocaleString("id-ID")}
                                </p>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Jumlah yang dikurangi
                                </label>

                                <input
                                    type="number"
                                    min="1"
                                    max={selectedBatch.quantity}
                                    step="1"
                                    required
                                    value={reduceAmount}
                                    onChange={(e) =>
                                        setReduceAmount(e.target.value)
                                    }
                                    placeholder="Masukkan jumlah"
                                    className={inputClass}
                                />
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeReduceForm}
                                    disabled={saving}
                                    className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                                >
                                    Batal
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                                >
                                    <Minus size={16} />
                                    {saving ? "Memproses..." : "Kurangi Stok"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Inventory Table */}
            <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">

                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 p-5">
                    <div>
                        <h3 className="font-bold text-gray-800">
                            Daftar Batch Inventaris
                        </h3>

                        <p className="mt-1 text-xs text-gray-500">
                            Data stok berdasarkan batch produk.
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

                {loading ? (
                    <div className="p-10 text-center text-gray-500">
                        Memuat data inventaris...
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1100px] text-left text-sm">

                            <thead className="bg-gray-50 text-gray-500">
                                <tr>
                                    <th className="px-5 py-4">Produk</th>
                                    <th className="px-5 py-4">Jumlah</th>
                                    <th className="px-5 py-4">Harga Beli</th>
                                    <th className="px-5 py-4">Harga Jual</th>
                                    <th className="px-5 py-4">Kedaluwarsa</th>
                                    <th className="px-5 py-4">Sisa Hari</th>
                                    <th className="px-5 py-4">Status</th>
                                    <th className="px-5 py-4">Potensi Kerugian</th>
                                    <th className="px-5 py-4">Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredBatches.map((batch) => {
                                    const expiryStatus = getExpiryStatus(
                                        batch.days_until_expiry
                                    );

                                    return (
                                        <tr
                                            key={batch.id}
                                            className="border-t border-gray-100 hover:bg-gray-50"
                                        >
                                            <td className="px-5 py-4 font-semibold text-gray-800">
                                                {batch.product_name}
                                                <p className="mt-1 text-xs font-normal text-gray-400">
                                                    Batch #{batch.id}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4 font-medium text-gray-700">
                                                {Number(batch.quantity).toLocaleString("id-ID")}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {formatCurrency(batch.purchase_price)}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {formatCurrency(batch.selling_price)}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {formatDate(batch.expiry_date)}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {Number(batch.days_until_expiry) < 0
                                                    ? "Lewat"
                                                    : `${batch.days_until_expiry} hari`}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${expiryStatus.className}`}
                                                >
                                                    {expiryStatus.label}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {formatCurrency(batch.potential_loss)}
                                            </td>

                                            <td className="px-5 py-4">
                                                <button
                                                    onClick={() => openReduceForm(batch)}
                                                    disabled={Number(batch.quantity) <= 0}
                                                    className="flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-600 hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    <PencilLine size={14} />
                                                    Kurangi
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}

                                {filteredBatches.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="9"
                                            className="px-5 py-10 text-center text-gray-400"
                                        >
                                            Tidak ada data inventaris ditemukan.
                                        </td>
                                    </tr>
                                )}
                            </tbody>

                        </table>
                    </div>
                )}
            </div>

        </div>
    );
}
