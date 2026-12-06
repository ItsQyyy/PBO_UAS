
const DiscountStrategy = require("./DiscountStrategy");

class ExpiringDiscount extends DiscountStrategy {
    calculateDiscount(price, daysUntilExpiry) {
        if (daysUntilExpiry <= 3) {
            return price * 0.30;
        }

        if (daysUntilExpiry <= 7) {
            return price * 0.15;
        }

        return price * 0.05;
    }
}

module.exports = ExpiringDiscount;
