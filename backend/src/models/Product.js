
class Product {
    #id;
    #name;
    #categoryId;
    #unit;
    #minimumStock;

    constructor(id, name, categoryId, unit, minimumStock) {
        this.#id = id;
        this.#name = name;
        this.#categoryId = categoryId;
        this.#unit = unit;
        this.#minimumStock = minimumStock;
    }

    get id() {
        return this.#id;
    }

    get name() {
        return this.#name;
    }

    get categoryId() {
        return this.#categoryId;
    }

    get unit() {
        return this.#unit;
    }

    get minimumStock() {
        return this.#minimumStock;
    }

    isLowStock(currentStock) {
        return currentStock <= this.#minimumStock;
    }
}

module.exports = Product;
