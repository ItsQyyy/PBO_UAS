import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, AlertTriangle, CalendarClock, PackageX, CheckCircle2 } from "lucide-react";

import api from "../services/api";

// Judul dan subjudul mengikuti halaman yang sedang dibuka.
// Sesuaikan path dengan route di App.jsx kamu.
const PAGE_TITLES = {
    "/": { title: "Dashboard", subtitle: "Ringkasan inventaris FoodStock" },
    "/dashboard": { title: "Dashboard", subtitle: "Ringkasan inventaris FoodStock" },
    "/products": { title: "Produk", subtitle: "Kelola data produk makanan" },
    "/inventory": { title: "Inventaris", subtitle: "Kelola stok berdasarkan batch" },
    "/expiration": { title: "Kedaluwarsa", subtitle: "Pantau tanggal kedaluwarsa produk" },
    "/discounts": { title: "Diskon", subtitle: "Diskon dinamis berdasarkan sisa hari" },
    "/losses": { title: "Potensi Kerugian", subtitle: "Nilai stok yang tidak sempat terjual" },
    "/restock": { title: "Restock", subtitle: "Rekomendasi pengadaan ulang produk" }
};

const REFRESH_MS = 60000;
const MAX_ITEMS = 6;

// Menyusun daftar notifikasi dari respons backend
const buildNotifications = (expirations, restocks) => {
    const list = [];

    expirations
        .filter((item) => Number(item.quantity) > 0)
        .forEach((item) => {
            const days = Number(item.days_until_expiry);

            if (item.expiration_status === "Kedaluwarsa") {
                list.push({
                    id: `exp-${item.id}`,
                    level: 0,
                    icon: PackageX,
                    tone: "bg-red-100 text-red-600",
                    title: `${item.product_name} sudah kedaluwarsa`,
                    detail: `${item.quantity} unit masih tercatat di stok`,
                    to: "/losses"
                });
            } else if (item.expiration_status === "Kritis") {
                list.push({
                    id: `exp-${item.id}`,
                    level: 1,
                    icon: AlertTriangle,
                    tone: "bg-red-100 text-red-600",
                    title: `${item.product_name} berstatus kritis`,
                    detail: `Kedaluwarsa ${days === 0 ? "hari ini" : `${days} hari lagi`}, ${item.quantity} unit`,
                    to: "/expiration"
                });
            } else if (item.expiration_status === "Mendekati Kedaluwarsa") {
                list.push({
                    id: `exp-${item.id}`,
                    level: 2,
                    icon: CalendarClock,
                    tone: "bg-orange-100 text-orange-600",
                    title: `${item.product_name} mendekati kedaluwarsa`,
                    detail: `Sisa ${days} hari, ${item.quantity} unit`,
                    to: "/discounts"
                });
            }
        });

    restocks
        .filter((item) => item.recommendation === "Perlu Restock")
        .forEach((item) => {
            list.push({
                id: `rst-${item.id}`,
                level: 3,
                icon: AlertTriangle,
                tone: "bg-yellow-100 text-yellow-700",
                title: `${item.name} perlu restock`,
                detail: `Stok ${item.current_stock} di bawah minimum ${item.minimum_stock}`,
                to: "/restock"
            });
        });

    return list.sort((a, b) => a.level - b.level);
};

export default function Navbar() {
    const location = useLocation();
    const navigate = useNavigate();

    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    const menuRef = useRef(null);

    const page =
        PAGE_TITLES[location.pathname] || PAGE_TITLES["/"];

    const fetchNotifications = async () => {
        try {
            const [expirationRes, restockRes] = await Promise.all([
                api.get("/expiration"),
                api.get("/restock")
            ]);

            setNotifications(
                buildNotifications(
                    expirationRes.data.data || [],
                    restockRes.data.data || []
                )
            );
            setFailed(false);
        } catch (err) {
            console.error("Notification Fetch Error:", err);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    // Ambil saat pertama tampil, lalu perbarui berkala
    useEffect(() => {
        fetchNotifications();

        const timer = setInterval(fetchNotifications, REFRESH_MS);
        return () => clearInterval(timer);
    }, []);

    // Perbarui juga saat pindah halaman (data bisa berubah setelah input stok)
    useEffect(() => {
        fetchNotifications();
        setOpen(false);
    }, [location.pathname]);

    // Tutup dropdown saat klik di luar atau tekan Escape
    useEffect(() => {
        if (!open) return;

        const handleClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setOpen(false);
            }
        };

        const handleKey = (e) => {
            if (e.key === "Escape") setOpen(false);
        };

        document.addEventListener("mousedown", handleClick);
        document.addEventListener("keydown", handleKey);

        return () => {
            document.removeEventListener("mousedown", handleClick);
            document.removeEventListener("keydown", handleKey);
        };
    }, [open]);

    const goTo = (path) => {
        setOpen(false);
        navigate(path);
    };

    const count = notifications.length;

    return (
        <header className="flex h-20 items-center justify-between border-b border-gray-200 bg-white px-8">
            <div>
                <h2 className="text-xl font-bold text-gray-800">
                    {page.title}
                </h2>
                <p className="text-sm text-gray-500">
                    {page.subtitle}
                </p>
            </div>

            <div className="flex items-center gap-5">
                <div className="relative" ref={menuRef}>
                    <button
                        onClick={() => setOpen((prev) => !prev)}
                        aria-label="Notifikasi"
                        aria-haspopup="true"
                        aria-expanded={open}
                        className="relative rounded-full p-2 text-gray-500 hover:bg-gray-100"
                    >
                        <Bell size={21} />

                        {count > 0 && (
                            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                                {count > 9 ? "9+" : count}
                            </span>
                        )}
                    </button>

                    {open && (
                        <div className="absolute right-0 z-50 mt-3 w-96 max-w-[90vw] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
                            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                                <h3 className="font-bold text-gray-800">
                                    Notifikasi
                                </h3>

                                <span className="text-xs text-gray-400">
                                    {count} perlu perhatian
                                </span>
                            </div>

                            <div className="max-h-96 overflow-y-auto">
                                {loading && (
                                    <p className="p-6 text-center text-sm text-gray-400">
                                        Memuat notifikasi...
                                    </p>
                                )}

                                {!loading && failed && (
                                    <p className="p-6 text-center text-sm text-red-600">
                                        Gagal memuat notifikasi. Pastikan backend berjalan.
                                    </p>
                                )}

                                {!loading && !failed && count === 0 && (
                                    <div className="flex flex-col items-center gap-2 p-8 text-center">
                                        <CheckCircle2 size={28} className="text-green-500" />
                                        <p className="text-sm text-gray-500">
                                            Semua stok aman. Tidak ada yang perlu ditangani.
                                        </p>
                                    </div>
                                )}

                                {!failed &&
                                    notifications.slice(0, MAX_ITEMS).map((item) => {
                                        const Icon = item.icon;

                                        return (
                                            <button
                                                key={item.id}
                                                onClick={() => goTo(item.to)}
                                                className="flex w-full items-start gap-3 border-b border-gray-50 px-5 py-4 text-left last:border-0 hover:bg-gray-50"
                                            >
                                                <span
                                                    className={`mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-full ${item.tone}`}
                                                >
                                                    <Icon size={17} />
                                                </span>

                                                <span className="min-w-0">
                                                    <span className="block truncate text-sm font-semibold text-gray-800">
                                                        {item.title}
                                                    </span>
                                                    <span className="mt-0.5 block text-xs text-gray-500">
                                                        {item.detail}
                                                    </span>
                                                </span>
                                            </button>
                                        );
                                    })}
                            </div>

                            {!failed && count > MAX_ITEMS && (
                                <button
                                    onClick={() => goTo("/expiration")}
                                    className="w-full border-t border-gray-100 px-5 py-3 text-center text-sm font-semibold text-green-700 hover:bg-green-50"
                                >
                                    Lihat semua ({count})
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 font-bold text-green-700">
                    AN
                </div>
            </div>
        </header>
    );
}