
const DiscountStrategy = require("./DiscountStrategy");

class NormalDiscount extends DiscountStrategy {
    calculateDiscount(price) {
        return price * 0.05;
    }
}

module.exports = NormalDiscount;

