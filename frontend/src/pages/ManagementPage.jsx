
import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import api from "../services/api";

const pageConfig = {
    products: {
        title: "Data Produk",
        endpoint: "/products",
        columns: [
            ["id", "ID"],
            ["name", "Nama Produk"],
            ["category_name", "Kategori"],
            ["unit", "Satuan"],
            ["minimum_stock", "Stok Minimum"],
            ["current_stock", "Stok Tersedia"],
            ["storage_condition", "Kondisi Penyimpanan"]
        ]
    },
    inventory: {
        title: "Inventaris",
        endpoint: "/inventory-batches",
        columns: [
            ["id", "ID Batch"],
            ["product_name", "Produk"],
            ["quantity", "Jumlah"],
            ["purchase_price", "Harga Beli"],
            ["selling_price", "Harga Jual"],
            ["expiry_date", "Tanggal Kedaluwarsa"],
            ["days_until_expiry", "Sisa Hari"]
        ]
    },
    expiration: {
        title: "Pemantauan Kedaluwarsa",
        endpoint: "/expiration",
        columns: [
            ["product_name", "Produk"],
            ["quantity", "Jumlah"],
            ["expiry_date", "Tanggal Kedaluwarsa"],
            ["days_until_expiry", "Sisa Hari"],
            ["expiration_status", "Status"],
            ["sales_priority", "Prioritas Penjualan"]
        ]
    },
    discounts: {
        title: "Perhitungan Diskon",
        endpoint: "/discounts",
        columns: [
            ["product_name", "Produk"],
            ["quantity", "Jumlah"],
            ["selling_price", "Harga Awal"],
            ["days_until_expiry", "Sisa Hari"],
            ["discount_amount", "Potongan"],
            ["final_price", "Harga Akhir"]
        ]
    },
    losses: {
        title: "Potensi Kerugian",
        endpoint: "/losses",
        columns: [
            ["product_name", "Produk"],
            ["quantity", "Jumlah"],
            ["purchase_price", "Harga Beli"],
            ["expiry_date", "Tanggal Kedaluwarsa"],
            ["potential_loss", "Potensi Kerugian"]
        ]
    },
    restock: {
        title: "Rekomendasi Restock",
        endpoint: "/restock",
        columns: [
            ["name", "Produk"],
            ["current_stock", "Stok Tersedia"],
            ["expired_stock", "Stok Kedaluwarsa"],
            ["minimum_stock", "Stok Minimum"],
            ["restock_needed", "Jumlah Restock"],
            ["recommendation", "Rekomendasi"]
        ]
    }
};

function formatValue(key, value) {
    if (value === null || value === undefined) return "-";

    if (
        key.includes("price") ||
        key.includes("loss") ||
        key.includes("discount")
    ) {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0
        }).format(Number(value) || 0);
    }

    if (key.includes("date")) {
        return new Date(value).toLocaleDateString("id-ID");
    }

    return value;
}

export default function ManagementPage({ type }) {
    const config = pageConfig[type];

    const [data, setData] = useState([]);
    const [totalLoss, setTotalLoss] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchData = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get(config.endpoint);

            setData(response.data.data || []);
            setTotalLoss(response.data.total_potential_loss || 0);
        } catch (err) {
            console.error("Management API Error:", err);
            setError("Gagal mengambil data dari server.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [type]);

    if (!config) {
        return <div className="p-8">Halaman tidak ditemukan.</div>;
    }

    return (
        <div className="space-y-6 p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">
                        {config.title}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Data sistem FoodStock
                    </p>
                </div>

                <button
                    onClick={fetchData}
                    className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white hover:bg-green-700"
                >
                    <RefreshCw size={17} />
                    Refresh Data
                </button>
            </div>

            {type === "losses" && (
                <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                    <p className="text-sm text-gray-500">
                        Total Potensi Kerugian
                    </p>
                    <h3 className="mt-2 text-2xl font-bold text-red-600">
                        {formatValue("total_loss", totalLoss)}
                    </h3>
                </div>
            )}

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                {loading ? (
                    <p className="p-8 text-center text-gray-500">
                        Memuat data...
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-max text-left text-sm">
                            <thead className="bg-gray-50 text-gray-500">
                                <tr>
                                    {config.columns.map(([key, label]) => (
                                        <th key={key} className="px-5 py-4 font-semibold">
                                            {label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {data.map((item, index) => (
                                    <tr
                                        key={item.id ?? index}
                                        className="border-t border-gray-100 hover:bg-gray-50"
                                    >
                                        {config.columns.map(([key]) => (
                                            <td
                                                key={key}
                                                className="whitespace-nowrap px-5 py-4 text-gray-700"
                                            >
                                                {formatValue(key, item[key])}
                                            </td>
                                        ))}
                                    </tr>
                                ))}

                                {data.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={config.columns.length}
                                            className="px-5 py-10 text-center text-gray-400"
                                        >
                                            Belum ada data.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <p className="text-sm text-gray-500">
                Menampilkan {data.length} data.
            </p>
        </div>
    );
}
