
const express = require("express");
const router = express.Router();

const ExpirationController = require("../controllers/ExpirationController");

router.get("/", ExpirationController.getAll);

module.exports = router;
