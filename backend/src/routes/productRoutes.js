
const express = require("express");
const router = express.Router();

const ProductController = require("../controllers/ProductController");

router.get("/", ProductController.getAll);
router.post("/", ProductController.create);

router.put("/:id", ProductController.update);

router.patch("/:id/restore", ProductController.restore);

router.delete("/:id/permanent", ProductController.permanentDelete);
router.delete("/:id", ProductController.delete);

module.exports = router;
