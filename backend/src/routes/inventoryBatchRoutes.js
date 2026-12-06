
const express = require("express");
const router = express.Router();

const InventoryBatchController = require("../controllers/InventoryBatchController");

router.get("/", InventoryBatchController.getAll);
router.post("/", InventoryBatchController.create);
router.patch("/:id/reduce-stock", InventoryBatchController.reduceStock);
module.exports = router;
