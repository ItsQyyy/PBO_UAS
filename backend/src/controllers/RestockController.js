
const db = require("../config/database");

class RestockController {

    static async getAll(req, res) {
        try {
            const [products] = await db.query(`
                SELECT
                    products.id,
                    products.name,
                    products.unit,
                    products.minimum_stock,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN inventory_batches.expiry_date >= CURDATE()
                                THEN inventory_batches.quantity
                                ELSE 0
                            END
                        ), 0
                    ) AS current_stock,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN inventory_batches.expiry_date < CURDATE()
                                THEN inventory_batches.quantity
                                ELSE 0
                            END
                        ), 0
                    ) AS expired_stock

                FROM products

                LEFT JOIN inventory_batches
                    ON products.id = inventory_batches.product_id

                GROUP BY
                    products.id,
                    products.name,
                    products.unit,
                    products.minimum_stock
            `);

            const data = products.map(product => {
                const currentStock = Number(product.current_stock);
                const expiredStock = Number(product.expired_stock);
                const minimumStock = Number(product.minimum_stock);

                const restockNeeded = Math.max(
                    minimumStock - currentStock,
                    0
                );

                return {
                    ...product,
                    current_stock: currentStock,
                    expired_stock: expiredStock,
                    restock_needed: restockNeeded,
                    recommendation:
                        restockNeeded > 0
                            ? "Perlu Restock"
                            : "Stok Aman"
                };
            });

            res.json({
                status: "success",
                data
            });

        } catch (error) {
           console.error("Restock Controller Error:", error);

            res.status(500).json({
                status: "error",
                message: "Terjadi kesalahan saat mengambil rekomendasi restock"
            });
        }
    }
}

module.exports = RestockController;
