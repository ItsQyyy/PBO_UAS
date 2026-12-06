import {
    LayoutDashboard,
    Package,
    Boxes,
    CalendarClock,
    Percent,
    TrendingDown,
    RefreshCcw,
    Beef
} from "lucide-react";
import { NavLink } from "react-router-dom";

const menuItems = [
    { label: "Dashboard", path: "/", icon: LayoutDashboard },
    { label: "Produk", path: "/products", icon: Package },
    { label: "Inventaris", path: "/inventory", icon: Boxes },
    { label: "Kedaluwarsa", path: "/expiration", icon: CalendarClock },
    { label: "Diskon", path: "/discounts", icon: Percent },
    { label: "Potensi Kerugian", path: "/losses", icon: TrendingDown },
    { label: "Restock", path: "/restock", icon: RefreshCcw }
];

export default function Sidebar() {
    return (
        <aside className="fixed left-0 top-0 z-20 flex h-screen w-64 flex-col border-r border-gray-200 bg-white">
            <div className="flex items-center gap-3 border-b border-gray-100 px-6 py-6">
                <div className="rounded-xl bg-green-600 p-2 text-white">
                    <Beef size={24} />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-gray-900">
                        FoodStocks
                    </h1>
                    <p className="text-xs text-gray-500">
                        Smart Inventory System
                    </p>
                </div>
            </div>

            <nav className="flex-1 space-y-2 px-4 py-6">
                <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Menu Utama
                </p>

                {menuItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            className={({ isActive }) =>
                                `flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                                    isActive
                                        ? "bg-green-600 text-white shadow-md shadow-green-100"
                                        : "text-gray-600 hover:bg-green-50 hover:text-green-700"
                                }`
                            }
                        >
                            <Icon size={19} />
                            {item.label}
                        </NavLink>
                    );
                })}
            </nav>

            <div className="m-4 rounded-xl bg-green-50 p-4">
                <p className="text-sm font-semibold text-green-800">
                    FoodStock
                </p>
                <p className="mt-1 text-xs text-green-700">
                    Kelola stok makanan dengan lebih cerdas.
                </p>
            </div>
        </aside>
    );
}