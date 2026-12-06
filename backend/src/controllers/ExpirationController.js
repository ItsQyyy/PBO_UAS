
const db = require("../config/database");
const ExpirationService = require("../services/ExpirationService");

class ExpirationController {

    static async getAll(req, res) {
        try {
            const [batches] = await db.query(`
                SELECT
                    inventory_batches.*,
                    products.name AS product_name,
                    DATEDIFF(inventory_batches.expiry_date, CURDATE())
                        AS days_until_expiry
                FROM inventory_batches
                JOIN products
                    ON inventory_batches.product_id = products.id
                ORDER BY inventory_batches.expiry_date ASC
            `);

            const data = batches.map(batch => ({
                ...batch,
                expiration_status:
                    ExpirationService.getExpirationStatus(
                        batch.days_until_expiry
                    ),
                sales_priority:
                    ExpirationService.getSalesPriority(
                        batch.days_until_expiry
                    )
            }));

            res.json({
                status: "success",
                data
            });

       } catch (error) {
            console.error("Expiration Controller Error:", error);

            res.status(500).json({
                status: "error",
                message: "Terjadi kesalahan saat mengambil data kedaluwarsa"
            });
        }
    }
}

module.exports = ExpirationController;
