
const db = require("../config/database");
const DiscountService = require("../services/DiscountService");

const discountService = new DiscountService();

class DiscountController {

    static async getAll(req, res) {
        try {
            const [batches] = await db.query(`
                SELECT
                    inventory_batches.id,
                    inventory_batches.quantity,
                    inventory_batches.selling_price,
                    inventory_batches.expiry_date,
                    products.name AS product_name,
                    DATEDIFF(
                        inventory_batches.expiry_date,
                        CURDATE()
                    ) AS days_until_expiry
                FROM inventory_batches
                JOIN products
                    ON inventory_batches.product_id = products.id
                WHERE
                    inventory_batches.expiry_date >= CURDATE()
                    AND inventory_batches.quantity > 0
            `);

            const data = batches.map(batch => {
                const discount = discountService.calculate(
                    Number(batch.selling_price),
                    Number(batch.days_until_expiry)
                );

                return {
                    ...batch,
                    discount_amount: discount,
                    final_price:
                        Number(batch.selling_price) - discount
                };
            });

            res.json({
                status: "success",
                data
            });

        } catch (error) {
            console.error("Discount Controller Error:", error);

            res.status(500).json({
                status: "error",
                message: "Terjadi kesalahan saat menghitung diskon"
            });
        }
    }
}

module.exports = DiscountController;
