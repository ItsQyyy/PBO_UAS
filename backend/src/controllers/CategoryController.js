
const db = require("../config/database");

class CategoryController {
    static async getAll(req, res) {
        try {
            const [categories] = await db.query(`
                SELECT id, name, description
                FROM categories
                ORDER BY name ASC
            `);

            res.json({
                status: "success",
                data: categories
            });
        } catch (error) {
            console.error("Category Controller Error:", error);

            res.status(500).json({
                status: "error",
                message: "Gagal mengambil data kategori"
            });
        }
    }
}

module.exports = CategoryController;
