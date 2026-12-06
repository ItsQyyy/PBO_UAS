
const NormalDiscount = require("../models/NormalDiscount");
const ExpiringDiscount = require("../models/ExpiringDiscount");

class DiscountService {
    constructor() {
        this.normalDiscount = new NormalDiscount();
        this.expiringDiscount = new ExpiringDiscount();
    }

    calculate(productPrice, daysUntilExpiry) {
        if (!Number.isFinite(Number(productPrice)) || Number(productPrice) < 0) {
            throw new Error("Harga produk tidak valid");
        }

        if (!Number.isFinite(Number(daysUntilExpiry))) {
            throw new Error("Tanggal kedaluwarsa tidak valid");
        }

        productPrice = Number(productPrice);
        daysUntilExpiry = Number(daysUntilExpiry);

        if (daysUntilExpiry < 0) {
            throw new Error(
                "Produk sudah kedaluwarsa dan tidak boleh dijual"
            );
        }

        let strategy;

        if (daysUntilExpiry <= 7) {
            strategy = this.expiringDiscount;
        } else {
            strategy = this.normalDiscount;
        }

        return strategy.calculateDiscount(
            productPrice,
            daysUntilExpiry
        );
    }
}

module.exports = DiscountService;
