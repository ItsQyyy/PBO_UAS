
const InventoryBatch = require("./models/InventoryBatch");

const batch = new InventoryBatch(
    1,
    1,
    50,
    8000,
    10000,
    "2026-12-20",
    "Suhu ruang"
);

console.log("Stok awal:", batch.quantity);
console.log("Sisa hari kedaluwarsa:", batch.getDaysUntilExpiry());
console.log("Potensi kerugian:", batch.getPotentialLoss());

batch.reduceStock(5);

console.log("Stok setelah penjualan:", batch.quantity);

// Tes exception handling
try {
    batch.reduceStock(100);
} catch (error) {
    console.log("Error:", error.message);
}