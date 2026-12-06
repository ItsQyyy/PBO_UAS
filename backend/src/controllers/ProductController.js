
const db = require("../config/database");
const Product = require("../models/Product");
const FoodProduct = require("../models/FoodProduct");

class ProductController {

    // Menampilkan semua produk
    static async getAll(req, res) {
        try {
            const [products] = await db.query(`
                SELECT
                    p.*,
                    c.name AS category_name,
                    COALESCE(stock.current_stock, 0) AS current_stock,
                    CASE
                        WHEN EXISTS (
                            SELECT 1
                            FROM inventory_batches ib
                            WHERE ib.product_id = p.id
                        ) THEN 1
                        ELSE 0
                    END AS has_inventory
                FROM products p
                LEFT JOIN categories c
                    ON p.category_id = c.id
                LEFT JOIN (
                    SELECT
                        product_id,
                        SUM(quantity) AS current_stock
                    FROM inventory_batches
                    WHERE expiry_date >= CURDATE()
                    GROUP BY product_id
                ) stock
                    ON p.id = stock.product_id
                ORDER BY p.name ASC
            `);

            const data = products.map(product => {
                const productObject = new Product(
                    product.id,
                    product.name,
                    product.category_id,
                    product.unit,
                    product.minimum_stock
                );

                const foodProduct = new FoodProduct(
                    product.id,
                    product.name,
                    product.category_id,
                    product.unit,
                    product.minimum_stock,
                    product.storage_condition || "Sesuai petunjuk kemasan"
                );

                return {
                    ...product,
                    current_stock: Number(product.current_stock),
                    is_active: Number(product.is_active),
                    has_inventory: Number(product.has_inventory),
                    is_low_stock: productObject.isLowStock(
                        Number(product.current_stock)
                    ),
                    storage_information:
                        foodProduct.getStorageInformation()
                };
            });

            return res.json({
                status: "success",
                data
            });

        } catch (error) {
            console.error("Get Products Error:", error);

            return res.status(500).json({
                status: "error",
                message: error.message
            });
        }
    }

    // Menambahkan produk
    static async create(req, res) {
        try {
            const {
                category_id,
                name,
                sku,
                unit,
                minimum_stock,
                storage_condition
            } = req.body;

            if (!name?.trim() || !unit?.trim()) {
                return res.status(400).json({
                    status: "error",
                    message: "Nama dan satuan produk wajib diisi"
                });
            }

            const minimumStock = Number(minimum_stock ?? 10);

            if (!Number.isFinite(minimumStock) || minimumStock < 0) {
                return res.status(400).json({
                    status: "error",
                    message: "Minimum stok tidak valid"
                });
            }

            const [result] = await db.query(
                `INSERT INTO products
                (
                    category_id,
                    name,
                    sku,
                    unit,
                    minimum_stock,
                    storage_condition,
                    is_active
                )
                VALUES (?, ?, ?, ?, ?, ?, 1)`,
                [
                    category_id || null,
                    name.trim(),
                    sku?.trim() || null,
                    unit.trim(),
                    minimumStock,
                    storage_condition?.trim() ||
                        "Sesuai petunjuk kemasan"
                ]
            );

            return res.status(201).json({
                status: "success",
                message: "Produk berhasil ditambahkan",
                id: result.insertId
            });

        } catch (error) {
            console.error("Create Product Error:", error);

            return res.status(500).json({
                status: "error",
                message: error.message
            });
        }
    }

    // Mengubah produk
    static async update(req, res) {
        try {
            const { id } = req.params;

            const {
                category_id,
                name,
                sku,
                unit,
                minimum_stock,
                storage_condition
            } = req.body;

            if (!name?.trim() || !unit?.trim()) {
                return res.status(400).json({
                    status: "error",
                    message: "Nama dan satuan produk wajib diisi"
                });
            }

            const minimumStock = Number(minimum_stock);

            if (!Number.isFinite(minimumStock) || minimumStock < 0) {
                return res.status(400).json({
                    status: "error",
                    message: "Minimum stok tidak valid"
                });
            }

            const [products] = await db.query(
                "SELECT id FROM products WHERE id = ?",
                [id]
            );

            if (products.length === 0) {
                return res.status(404).json({
                    status: "error",
                    message: "Produk tidak ditemukan"
                });
            }

            await db.query(
                `UPDATE products
                SET category_id = ?,
                    name = ?,
                    sku = ?,
                    unit = ?,
                    minimum_stock = ?,
                    storage_condition = ?
                WHERE id = ?`,
                [
                    category_id || null,
                    name.trim(),
                    sku?.trim() || null,
                    unit.trim(),
                    minimumStock,
                    storage_condition?.trim() ||
                        "Sesuai petunjuk kemasan",
                    id
                ]
            );

            return res.json({
                status: "success",
                message: "Produk berhasil diperbarui"
            });

        } catch (error) {
            console.error("Update Product Error:", error);

            return res.status(500).json({
                status: "error",
                message: error.message
            });
        }
    }

    // Menonaktifkan produk (soft delete)
    static async delete(req, res) {
        try {
            const { id } = req.params;

            const [products] = await db.query(
                "SELECT id, is_active FROM products WHERE id = ?",
                [id]
            );

            if (products.length === 0) {
                return res.status(404).json({
                    status: "error",
                    message: "Produk tidak ditemukan"
                });
            }

            if (Number(products[0].is_active) === 0) {
                return res.status(400).json({
                    status: "error",
                    message: "Produk sudah berstatus nonaktif"
                });
            }

            await db.query(
                "UPDATE products SET is_active = 0 WHERE id = ?",
                [id]
            );

            return res.json({
                status: "success",
                message: "Produk berhasil dinonaktifkan"
            });

        } catch (error) {
            console.error("Deactivate Product Error:", error);

            return res.status(500).json({
                status: "error",
                message: error.message
            });
        }
    }

    // Mengaktifkan kembali produk
    static async restore(req, res) {
        try {
            const { id } = req.params;

            const [products] = await db.query(
                "SELECT id, is_active FROM products WHERE id = ?",
                [id]
            );

            if (products.length === 0) {
                return res.status(404).json({
                    status: "error",
                    message: "Produk tidak ditemukan"
                });
            }

            if (Number(products[0].is_active) === 1) {
                return res.status(400).json({
                    status: "error",
                    message: "Produk sudah berstatus aktif"
                });
            }

            await db.query(
                "UPDATE products SET is_active = 1 WHERE id = ?",
                [id]
            );

            return res.json({
                status: "success",
                message: "Produk berhasil diaktifkan kembali"
            });

        } catch (error) {
            console.error("Restore Product Error:", error);

            return res.status(500).json({
                status: "error",
                message: error.message
            });
        }
    }

    // Menghapus produk secara permanen
    static async permanentDelete(req, res) {
        const connection = await db.getConnection();

        try {
            const { id } = req.params;

            await connection.beginTransaction();

            const [products] = await connection.query(
                "SELECT id, name FROM products WHERE id = ? FOR UPDATE",
                [id]
            );

            if (products.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    status: "error",
                    message: "Produk tidak ditemukan"
                });
            }

            const [batches] = await connection.query(
                `SELECT COUNT(*) AS total
                FROM inventory_batches
                WHERE product_id = ?`,
                [id]
            );

            if (Number(batches[0].total) > 0) {
                await connection.rollback();

                return res.status(409).json({
                    status: "error",
                    message:
                        "Produk tidak dapat dihapus permanen karena masih memiliki riwayat inventaris"
                });
            }

            await connection.query(
                "DELETE FROM products WHERE id = ?",
                [id]
            );

            await connection.commit();

            return res.json({
                status: "success",
                message: "Produk berhasil dihapus permanen"
            });

        } catch (error) {
            await connection.rollback();

            console.error("Permanent Delete Product Error:", error);

            if (error.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    status: "error",
                    message:
                        "Produk masih terhubung dengan data lain dan tidak dapat dihapus permanen"
                });
            }

            return res.status(500).json({
                status: "error",
                message: "Terjadi kesalahan saat menghapus produk"
            });

        } finally {
            connection.release();
        }
    }
}

module.exports = ProductController;
