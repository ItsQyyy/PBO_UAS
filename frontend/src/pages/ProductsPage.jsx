
import { useEffect, useState } from "react";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    RotateCcw,
    X,
    Package,
    RefreshCw,
    Power,
    AlertTriangle,
    LockKeyhole
} from "lucide-react";

import api from "../services/api";

export default function ProductsPage() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const initialForm = {
        category_id: "",
        name: "",
        sku: "",
        unit: "",
        minimum_stock: 10,
        storage_condition: "Sesuai petunjuk kemasan"
    };

    const [form, setForm] = useState(initialForm);

    // Mengambil data produk dan kategori
    const fetchData = async () => {
        try {
            setLoading(true);

            const [productResponse, categoryResponse] =
                await Promise.all([
                    api.get("/products"),
                    api.get("/categories")
                ]);

            setProducts(productResponse.data.data || []);
            setCategories(categoryResponse.data.data || []);

        } catch (error) {
            console.error("Fetch Products Error:", error);

            alert(
                error.response?.data?.message ||
                "Gagal mengambil data produk"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Format angka
    const formatNumber = (value) => {
        return Number(value || 0).toLocaleString("id-ID");
    };

    // Mengubah input form
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Menutup dan mengosongkan form
    const resetForm = () => {
        setForm(initialForm);
        setEditingId(null);
        setShowForm(false);
    };

    // Menampilkan form tambah produk
    const handleAdd = () => {
        setForm(initialForm);
        setEditingId(null);
        setShowForm(true);
    };

    // Menampilkan form edit produk
    const handleEdit = (product) => {
        if (Number(product.is_active) !== 1) {
            alert("Produk nonaktif tidak dapat diedit");
            return;
        }

        setEditingId(product.id);

        setForm({
            category_id: product.category_id || "",
            name: product.name || "",
            sku: product.sku || "",
            unit: product.unit || "",
            minimum_stock: product.minimum_stock ?? 10,
            storage_condition:
                product.storage_condition ||
                "Sesuai petunjuk kemasan"
        });

        setShowForm(true);
    };

    // Menambah atau memperbarui produk
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.name.trim() || !form.unit.trim()) {
            alert("Nama dan satuan produk wajib diisi");
            return;
        }

        const minimumStock = Number(form.minimum_stock);

        if (!Number.isFinite(minimumStock) || minimumStock < 0) {
            alert("Minimum stok tidak valid");
            return;
        }

        const payload = {
            ...form,
            category_id: form.category_id || null,
            name: form.name.trim(),
            sku: form.sku.trim(),
            unit: form.unit.trim(),
            minimum_stock: minimumStock
        };

        try {
            setSaving(true);

            if (editingId) {
                await api.put(`/products/${editingId}`, payload);
                alert("Produk berhasil diperbarui");
            } else {
                await api.post("/products", payload);
                alert("Produk berhasil ditambahkan");
            }

            resetForm();
            await fetchData();

        } catch (error) {
            console.error("Save Product Error:", error);

            alert(
                error.response?.data?.message ||
                "Gagal menyimpan produk"
            );
        } finally {
            setSaving(false);
        }
    };

    // Menonaktifkan produk
    const handleDeactivate = async (product) => {
        const confirmed = window.confirm(
            `Nonaktifkan produk "${product.name}"?\n\n` +
            "Produk tidak dapat digunakan untuk batch inventaris baru. " +
            "Riwayat batch yang sudah ada tetap disimpan."
        );

        if (!confirmed) return;

        try {
            await api.delete(`/products/${product.id}`);

            alert("Produk berhasil dinonaktifkan");
            await fetchData();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Gagal menonaktifkan produk"
            );
        }
    };

    // Mengaktifkan kembali produk
    const handleRestore = async (product) => {
        const confirmed = window.confirm(
            `Aktifkan kembali produk "${product.name}"?`
        );

        if (!confirmed) return;

        try {
            await api.patch(`/products/${product.id}/restore`);

            alert("Produk berhasil diaktifkan kembali");
            await fetchData();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Gagal mengaktifkan produk"
            );
        }
    };

    // Menghapus produk secara permanen
    const handlePermanentDelete = async (product) => {
        if (Number(product.has_inventory) === 1) {
            alert(
                "Produk tidak dapat dihapus karena memiliki riwayat inventaris."
            );
            return;
        }

        const confirmed = window.confirm(
            `Hapus permanen produk "${product.name}"?\n\n` +
            "Data yang dihapus tidak dapat dikembalikan."
        );

        if (!confirmed) return;

        try {
            await api.delete(
                `/products/${product.id}/permanent`
            );

            alert("Produk berhasil dihapus permanen");
            await fetchData();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Gagal menghapus produk"
            );
        }
    };

    // Pencarian produk
    const filteredProducts = products.filter((product) => {
        const keyword = search.toLowerCase();

        return (
            product.name?.toLowerCase().includes(keyword) ||
            product.sku?.toLowerCase().includes(keyword) ||
            product.category_name?.toLowerCase().includes(keyword)
        );
    });

    const totalProducts = products.length;

    const activeProducts = products.filter(
        (product) => Number(product.is_active) === 1
    ).length;

    const inactiveProducts = products.filter(
        (product) => Number(product.is_active) === 0
    ).length;

    return (
        <div className="p-6 md:p-8 space-y-6">

            {/* HEADER */}
            <div className="flex flex-col md:flex-row
                md:items-center md:justify-between gap-4">

                <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        Manajemen Produk
                    </h1>

                    <p className="text-sm text-gray-500 mt-1">
                        Kelola data dan status produk FoodStock
                    </p>
                </div>

                <div className="flex items-center gap-2">

                    <button
                        onClick={fetchData}
                        disabled={loading}
                        className="inline-flex items-center gap-2
                        px-4 py-2.5 bg-white border border-gray-200
                        text-gray-700 rounded-lg shadow-sm
                        hover:bg-gray-50 transition disabled:opacity-50"
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                    <button
                        onClick={handleAdd}
                       className="flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
                    >
                        <Plus size={17} />
                        Tambah Produk
                    </button>

                </div>
            </div>

            {/* STATISTICS */}
            <div className="grid grid-cols-1 sm:grid-cols-2
                lg:grid-cols-3 gap-4">

                <div className="bg-white p-5 rounded-xl
                    border border-gray-200 shadow-sm">

                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-blue-50 rounded-lg">
                            <Package className="text-blue-600" size={22} />
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">
                                Total Produk
                            </p>
                            <h3 className="text-2xl font-bold text-gray-800">
                                {totalProducts}
                            </h3>
                        </div>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl
                    border border-gray-200 shadow-sm">

                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-green-50 rounded-lg">
                            <Power className="text-green-600" size={22} />
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">
                                Produk Aktif
                            </p>
                            <h3 className="text-2xl font-bold text-gray-800">
                                {activeProducts}
                            </h3>
                        </div>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl
                    border border-gray-200 shadow-sm">

                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-orange-50 rounded-lg">
                            <AlertTriangle
                                className="text-orange-500"
                                size={22}
                            />
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">
                                Produk Nonaktif
                            </p>
                            <h3 className="text-2xl font-bold text-gray-800">
                                {inactiveProducts}
                            </h3>
                        </div>
                    </div>
                </div>

            </div>

            {/* FORM TAMBAH / EDIT */}
            {showForm && (
                <div className="bg-white border border-gray-200
                    rounded-xl shadow-sm p-6">

                    <div className="flex items-center justify-between mb-6">

                        <div>
                            <h2 className="text-lg font-semibold text-gray-800">
                                {editingId ? "Edit Produk" : "Tambah Produk"}
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                Lengkapi informasi produk di bawah ini
                            </p>
                        </div>

                        <button
                            onClick={resetForm}
                            className="p-2 rounded-lg hover:bg-gray-100
                            text-gray-500 transition"
                        >
                            <X size={20} />
                        </button>

                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="grid grid-cols-1 md:grid-cols-2 gap-5"
                    >

                        <div>
                            <label className="block text-sm font-medium
                                text-gray-700 mb-2">
                                Nama Produk *
                            </label>

                            <input
                                type="text"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                required
                                placeholder="Contoh: Beras Premium"
                                className="w-full border border-gray-200
                                rounded-lg px-3 py-2.5 outline-none
                                focus:ring-2 focus:ring-blue-100
                                focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium
                                text-gray-700 mb-2">
                                Kategori
                            </label>

                            <select
                                name="category_id"
                                value={form.category_id}
                                onChange={handleChange}
                                className="w-full border border-gray-200
                                rounded-lg px-3 py-2.5 bg-white outline-none
                                focus:ring-2 focus:ring-blue-100
                                focus:border-blue-500"
                            >
                                <option value="">Pilih kategori</option>

                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium
                                text-gray-700 mb-2">
                                SKU
                            </label>

                            <input
                                type="text"
                                name="sku"
                                value={form.sku}
                                onChange={handleChange}
                                placeholder="Contoh: BR002"
                                className="w-full border border-gray-200
                                rounded-lg px-3 py-2.5 outline-none
                                focus:ring-2 focus:ring-blue-100
                                focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium
                                text-gray-700 mb-2">
                                Satuan *
                            </label>

                            <select
                                name="unit"
                                value={form.unit}
                                onChange={handleChange}
                                required
                                className="w-full border border-gray-200
                                rounded-lg px-3 py-2.5 bg-white outline-none
                                focus:ring-2 focus:ring-blue-100
                                focus:border-blue-500"
                            >
                                <option value="">Pilih satuan</option>
                                <option value="pcs">Pcs</option>
                                <option value="kg">Kg</option>
                                <option value="gram">Gram</option>
                                <option value="liter">Liter</option>
                                <option value="ml">Ml</option>
                                <option value="pack">Pack</option>
                                <option value="dus">Dus</option>
                                <option value="botol">Botol</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium
                                text-gray-700 mb-2">
                                Minimum Stok
                            </label>

                            <input
                                type="number"
                                name="minimum_stock"
                                min="0"
                                value={form.minimum_stock}
                                onChange={handleChange}
                                className="w-full border border-gray-200
                                rounded-lg px-3 py-2.5 outline-none
                                focus:ring-2 focus:ring-blue-100
                                focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium
                                text-gray-700 mb-2">
                                Kondisi Penyimpanan
                            </label>

                            <input
                                type="text"
                                name="storage_condition"
                                value={form.storage_condition}
                                onChange={handleChange}
                                placeholder="Contoh: Simpan di tempat sejuk"
                                className="w-full border border-gray-200
                                rounded-lg px-3 py-2.5 outline-none
                                focus:ring-2 focus:ring-blue-100
                                focus:border-blue-500"
                            />
                        </div>

                        <div className="md:col-span-2 flex
                            justify-end gap-3 pt-3 border-t border-gray-100">

                            <button
                                type="button"
                                onClick={resetForm}
                                className="px-4 py-2.5 border
                                border-gray-200 rounded-lg text-gray-600
                                hover:bg-gray-50 transition"
                            >
                                Batal
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="px-5 py-2.5 bg-blue-600
                                text-white rounded-lg hover:bg-blue-700
                                disabled:opacity-50 transition"
                            >
                                {saving
                                    ? "Menyimpan..."
                                    : editingId
                                        ? "Simpan Perubahan"
                                        : "Simpan Produk"
                                }
                            </button>

                        </div>

                    </form>
                </div>
            )}

            {/* TABEL PRODUK */}
            <div className="bg-white border border-gray-200
                rounded-xl shadow-sm overflow-hidden">

                {/* SEARCH */}
                <div className="p-5 border-b border-gray-100">

                    <div className="relative max-w-md">

                        <Search
                            size={18}
                            className="absolute left-3 top-3
                            text-gray-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama, SKU, kategori..."
                            className="w-full border border-gray-200
                            rounded-lg pl-10 pr-4 py-2.5 outline-none
                            focus:ring-2 focus:ring-blue-100
                            focus:border-blue-500"
                        />

                    </div>
                </div>

                {/* TABLE */}
                <div className="overflow-x-auto">

                    <table className="w-full text-sm text-left">

                        <thead className="bg-gray-50 text-gray-600">
                            <tr>
                                <th className="px-5 py-4 font-semibold">
                                    Produk
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Kategori
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    SKU
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Satuan
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Stok
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Minimum
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Status
                                </th>

                                <th className="px-5 py-4 font-semibold text-center">
                                    Aksi
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {loading ? (
                                <tr>
                                    <td
                                        colSpan="8"
                                        className="px-5 py-12 text-center text-gray-500"
                                    >
                                        Memuat data produk...
                                    </td>
                                </tr>
                            ) : filteredProducts.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="8"
                                        className="px-5 py-12 text-center text-gray-500"
                                    >
                                        Produk tidak ditemukan
                                    </td>
                                </tr>
                            ) : (
                                filteredProducts.map((product) => {
                                    const isActive =
                                        Number(product.is_active) === 1;

                                    const hasInventory =
                                        Number(product.has_inventory) === 1;

                                    return (
                                        <tr
                                            key={product.id}
                                            className="hover:bg-gray-50 transition-colors"
                                        >

                                            {/* PRODUK */}
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-gray-800">
                                                    {product.name}
                                                </p>

                                                <p className="text-xs text-gray-400 mt-1">
                                                    {product.storage_condition ||
                                                        "Sesuai petunjuk kemasan"}
                                                </p>
                                            </td>

                                            {/* KATEGORI */}
                                            <td className="px-5 py-4 text-gray-600">
                                                {product.category_name || "-"}
                                            </td>

                                            {/* SKU */}
                                            <td className="px-5 py-4 text-gray-600">
                                                {product.sku || "-"}
                                            </td>

                                            {/* SATUAN */}
                                            <td className="px-5 py-4 text-gray-600">
                                                {product.unit}
                                            </td>

                                            {/* STOK */}
                                            <td className="px-5 py-4">
                                                <span className="font-semibold text-gray-800">
                                                    {formatNumber(product.current_stock)}
                                                </span>
                                            </td>

                                            {/* MINIMUM */}
                                            <td className="px-5 py-4 text-gray-600">
                                                {formatNumber(product.minimum_stock)}
                                            </td>

                                            {/* STATUS */}
                                            <td className="px-5 py-4">
                                                {isActive ? (
                                                    <span className="inline-flex
                                                        items-center px-2.5 py-1
                                                        rounded-full text-xs
                                                        font-medium bg-green-50
                                                        text-green-700">
                                                        Aktif
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex
                                                        items-center px-2.5 py-1
                                                        rounded-full text-xs
                                                        font-medium bg-gray-100
                                                        text-gray-600">
                                                        Nonaktif
                                                    </span>
                                                )}
                                            </td>

                                            {/* AKSI */}
                                            <td className="px-5 py-4">
                                                <div className="flex items-center
                                                    justify-center gap-2 flex-wrap">

                                                    {isActive && (
                                                        <>
                                                            <button
                                                                onClick={() => handleEdit(product)}
                                                                title="Edit produk"
                                                                className="inline-flex
                                                                items-center gap-1.5
                                                                px-3 py-2 rounded-lg
                                                                text-xs font-medium
                                                                text-blue-700 bg-blue-50
                                                                hover:bg-blue-100 transition"
                                                            >
                                                                <Pencil size={14} />
                                                                Edit
                                                            </button>

                                                            <button
                                                                onClick={() => handleDeactivate(product)}
                                                                title="Nonaktifkan produk"
                                                                className="inline-flex
                                                                items-center gap-1.5
                                                                px-3 py-2 rounded-lg
                                                                text-xs font-medium
                                                                text-orange-700 bg-orange-50
                                                                hover:bg-orange-100 transition"
                                                            >
                                                                <Power size={14} />
                                                                Nonaktifkan
                                                            </button>
                                                        </>
                                                    )}

                                                    {!isActive && (
                                                        <button
                                                            onClick={() => handleRestore(product)}
                                                            title="Aktifkan kembali"
                                                            className="inline-flex
                                                            items-center gap-1.5
                                                            px-3 py-2 rounded-lg
                                                            text-xs font-medium
                                                            text-green-700 bg-green-50
                                                            hover:bg-green-100 transition"
                                                        >
                                                            <RotateCcw size={14} />
                                                            Aktifkan
                                                        </button>
                                                    )}

                                                    {hasInventory ? (
                                                        <button
                                                            type="button"
                                                            disabled
                                                            title="Tidak dapat dihapus karena memiliki riwayat inventaris"
                                                            className="inline-flex
                                                            items-center gap-1.5
                                                            px-3 py-2 rounded-lg
                                                            text-xs font-medium
                                                            text-gray-400 bg-gray-100
                                                            cursor-not-allowed"
                                                        >
                                                            <LockKeyhole size={14} />
                                                            Terkunci
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => handlePermanentDelete(product)}
                                                            title="Hapus permanen"
                                                            className="inline-flex
                                                            items-center gap-1.5
                                                            px-3 py-2 rounded-lg
                                                            text-xs font-medium
                                                            text-red-700 bg-red-50
                                                            hover:bg-red-100 transition"
                                                        >
                                                            <Trash2 size={14} />
                                                            Hapus
                                                        </button>
                                                    )}

                                                </div>

                                                {hasInventory && (
                                                    <p className="text-[11px]
                                                        text-gray-400 text-center mt-2">
                                                        Memiliki riwayat inventaris
                                                    </p>
                                                )}
                                            </td>

                                        </tr>
                                    );
                                })
                            )}

                        </tbody>
                    </table>
                </div>

                {/* FOOTER */}
                <div className="px-5 py-3 border-t border-gray-100
                    bg-gray-50 text-xs text-gray-500">
                    Menampilkan {filteredProducts.length} dari {totalProducts} produk
                </div>

            </div>
        </div>
    );
}
