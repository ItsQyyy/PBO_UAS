
const express = require("express");
const router = express.Router();

const RestockController = require("../controllers/RestockController");

router.get("/", RestockController.getAll);

module.exports = router;
