import { Routes, Route } from "react-router-dom";
import Sidebar from "./components/sidebar";
import Navbar from "./components/navbar";
import Dashboard from "./pages/dashboard";
import ManagementPage from "./pages/ManagementPage";
import ProductsPage from "./pages/ProductsPage";
import InventoryPage from "./pages/InventoryPage";
import ExpirationPage from "./pages/ExpirationPage";
import DiscountPage from "./pages/DiscountPage";
import LossPage from "./pages/Losspage";
import RestockPage from "./pages/RestockPage";
export default function App() {
    return (
        <div className="min-h-screen bg-gray-50">
            <Sidebar />

            <main className="ml-64 min-h-screen">
                <Navbar />

                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/products" element={<ProductsPage />} />
                    <Route path="/inventory" element={<InventoryPage />} />
                    <Route path="/expiration" element={<ExpirationPage />} />
                    <Route path="/discounts" element={<DiscountPage />} />
                    <Route path="/losses" element={<LossPage />} />
                    <Route path="/restock" element={<RestockPage/>} />
                </Routes>
            </main>
        </div>
    );
}