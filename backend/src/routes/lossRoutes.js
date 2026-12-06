
const express = require("express");
const router = express.Router();

const LossController = require("../controllers/LossController");

router.get("/", LossController.getAll);

module.exports = router;
