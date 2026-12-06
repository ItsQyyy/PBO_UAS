
const express = require("express");
const cors = require("cors");
const db = require("./config/database");

require("dotenv").config();

const app = express();
const productRoutes = require("./routes/productRoutes");
const inventoryBatchRoutes = require("./routes/inventoryBatchRoutes");
const expirationRoutes = require("./routes/expirationRoutes");
const discountRoutes = require("./routes/discountRoutes");
const lossRoutes = require("./routes/lossRoutes");
const restockRoutes = require("./routes/restockRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());
app.use("/api/products", productRoutes);
app.use("/api/inventory-batches", inventoryBatchRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/expiration", expirationRoutes);
app.use("/api/discounts", discountRoutes);
app.use("/api/losses", lossRoutes);
app.use("/api/restock", restockRoutes);

// Endpoint utama
app.get("/", (req, res) => {
    res.json({
        message: "FoodStock API is running!",
        status: "success"
    });
});

// Tes koneksi database
app.get("/api/health", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT DATABASE() AS database_name");

        res.json({
            status: "OK",
            message: "Backend dan MySQL terhubung!",
            database: rows[0].database_name
        });
    } catch (error) {
        res.status(500).json({
            status: "ERROR",
            message: "Koneksi database gagal",
            error: error.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`FoodStock berjalan di http://localhost:${PORT}`);
});
