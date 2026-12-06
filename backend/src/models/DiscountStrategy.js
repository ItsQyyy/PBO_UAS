
class DiscountStrategy {
    constructor() {
        if (new.target === DiscountStrategy) {
            throw new Error(
                "DiscountStrategy tidak dapat dibuat secara langsung"
            );
        }
    }

    calculateDiscount(price) {
        throw new Error(
            "Method calculateDiscount() harus diimplementasikan"
        );
    }
}

module.exports = DiscountStrategy;
