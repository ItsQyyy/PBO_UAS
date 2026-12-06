
const db = require("../config/database");
const InventoryBatch = require("../models/InventoryBatch");

class InventoryBatchController {

    // Menampilkan seluruh batch stok
    static async getAll(req, res) {
        try {
            const [batches] = await db.query(`
                SELECT
                    inventory_batches.*,
                    products.name AS product_name
                FROM inventory_batches
                JOIN products
                    ON inventory_batches.product_id = products.id
                ORDER BY inventory_batches.expiry_date ASC
            `);

            const data = batches.map(batch => {
                const inventory = new InventoryBatch(
                    batch.id,
                    batch.product_id,
                    batch.quantity,
                    batch.purchase_price,
                    batch.selling_price,
                    batch.expiry_date,
                    batch.storage_condition
                );

                return {
                    ...batch,
                    days_until_expiry: inventory.getDaysUntilExpiry(),
                    potential_loss: inventory.getPotentialLoss()
                };
            });

            res.json({
                status: "success",
                data
            });

        } catch (error) {
            console.error("Inventory Batch Get Error:", error);

            res.status(500).json({
                status: "error",
                message: "Terjadi kesalahan saat mengambil data batch stok"
            });
        }
    }

    // Menambahkan batch stok
    static async create(req, res) {
        try {
            const {
                product_id,
                quantity,
                purchase_price,
                selling_price,
                expiry_date
            } = req.body;

            const productId = Number(product_id);
            const stockQuantity = Number(quantity);
            const purchasePrice = Number(purchase_price);
            const sellingPrice = Number(selling_price);

            // Validasi tanggal kedaluwarsa
            const validExpiryDate =
                typeof expiry_date === "string" &&
                /^\d{4}-\d{2}-\d{2}$/.test(expiry_date) &&
                !Number.isNaN(Date.parse(expiry_date)) &&
                new Date(expiry_date).toISOString().slice(0, 10) === expiry_date;

            // Validasi seluruh input
            if (
                !Number.isInteger(productId) ||
                productId <= 0 ||
                !Number.isInteger(stockQuantity) ||
                stockQuantity <= 0 ||
                !Number.isFinite(purchasePrice) ||
                purchasePrice < 0 ||
                !Number.isFinite(sellingPrice) ||
                sellingPrice < 0 ||
                !validExpiryDate
            ) {
                return res.status(400).json({
                    status: "error",
                    message: "Data batch stok tidak valid atau belum lengkap"
                });
            }

            // Memastikan produk tersedia
            const [products] = await db.query(
    "SELECT id, is_active FROM products WHERE id = ?",
    [productId]
);

if (products.length === 0) {
    return res.status(404).json({
        status: "error",
        message: "Produk tidak ditemukan"
    });
}

if (Number(products[0].is_active) !== 1) {
    return res.status(400).json({
        status: "error",
        message: "Produk nonaktif tidak dapat digunakan untuk inventaris baru"
    });
}

            if (products.length === 0) {
                return res.status(404).json({
                    status: "error",
                    message: "Produk tidak ditemukan"
                });
            }

            // Menyimpan batch ke database
            const [result] = await db.query(
                `INSERT INTO inventory_batches
                (
                    product_id,
                    quantity,
                    purchase_price,
                    selling_price,
                    expiry_date
                )
                VALUES (?, ?, ?, ?, ?)`,
                [
                    productId,
                    stockQuantity,
                    purchasePrice,
                    sellingPrice,
                    expiry_date
                ]
            );

            res.status(201).json({
                status: "success",
                message: "Batch stok berhasil ditambahkan",
                id: result.insertId
            });

        } catch (error) {
            console.error("Inventory Batch Create Error:", error);

            res.status(500).json({
                status: "error",
                message: "Terjadi kesalahan saat menambahkan batch stok"
            });
        }
    }

    // Mengurangi jumlah stok
    static async reduceStock(req, res) {
        let connection;

        try {
            connection = await db.getConnection();

            const { id } = req.params;
            const amount = Number(req.body.amount);

            // Validasi jumlah pengurangan
            if (!Number.isInteger(amount) || amount <= 0) {
                return res.status(400).json({
                    status: "error",
                    message: "Jumlah pengurangan harus bilangan bulat positif"
                });
            }

            await connection.beginTransaction();

            // Mengunci baris selama transaksi berlangsung
            const [rows] = await connection.query(
                `SELECT *
                 FROM inventory_batches
                 WHERE id = ?
                 FOR UPDATE`,
                [id]
            );

            if (rows.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    status: "error",
                    message: "Batch stok tidak ditemukan"
                });
            }

            const batch = rows[0];

            const inventory = new InventoryBatch(
                batch.id,
                batch.product_id,
                batch.quantity,
                batch.purchase_price,
                batch.selling_price,
                batch.expiry_date,
                batch.storage_condition
            );

            // Validasi dan pengurangan stok melalui model
            inventory.reduceStock(amount);

            // Memperbarui jumlah stok
            await connection.query(
                `UPDATE inventory_batches
                 SET quantity = ?
                 WHERE id = ?`,
                [inventory.quantity, id]
            );

            await connection.commit();

            res.json({
                status: "success",
                message: "Stok berhasil dikurangi",
                previous_stock: Number(batch.quantity),
                reduced_stock: amount,
                remaining_stock: inventory.quantity
            });

        } catch (error) {
            if (connection) {
                await connection.rollback();
            }

            console.error("Inventory Batch Reduce Error:", error);

            const isValidationError = [
                "Jumlah pengurangan harus bilangan positif",
                "Stok tidak mencukupi"
            ].includes(error.message);

            res.status(isValidationError ? 400 : 500).json({
                status: "error",
                message: isValidationError
                    ? error.message
                    : "Terjadi kesalahan saat mengurangi stok"
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
}

module.exports = InventoryBatchController;
