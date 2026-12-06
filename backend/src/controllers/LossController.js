
const db = require("../config/database");

class LossController {

    static async getAll(req, res) {
        try {
            const [batches] = await db.query(`
                SELECT
                    inventory_batches.id,
                    inventory_batches.product_id,
                    inventory_batches.quantity,
                    inventory_batches.purchase_price,
                    inventory_batches.expiry_date,
                    products.name AS product_name,
                    DATEDIFF(
                        inventory_batches.expiry_date,
                        CURDATE()
                    ) AS days_until_expiry
                FROM inventory_batches
                JOIN products
                    ON inventory_batches.product_id = products.id
                WHERE inventory_batches.expiry_date < CURDATE()
                ORDER BY inventory_batches.expiry_date ASC
            `);

            const data = batches.map(batch => ({
                ...batch,
                potential_loss:
                    Number(batch.quantity) *
                    Number(batch.purchase_price)
            }));

            const totalPotentialLoss = data.reduce(
                (total, batch) => total + batch.potential_loss,
                0
            );

            res.json({
                status: "success",
                total_potential_loss: totalPotentialLoss,
                data
            });

        } catch (error) {
            console.error("Loss Controller Error:", error);

            res.status(500).json({
                status: "error",
                message: "Terjadi kesalahan saat menghitung potensi kerugian"
            });
        }
    }
}

module.exports = LossController;
