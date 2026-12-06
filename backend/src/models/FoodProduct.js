
const Product = require("./Product");

class FoodProduct extends Product {
    #storageCondition;

    constructor(id, name, categoryId, unit, minimumStock, storageCondition) {
        super(id, name, categoryId, unit, minimumStock);
        this.#storageCondition = storageCondition;
    }

    get storageCondition() {
        return this.#storageCondition;
    }

    getStorageInformation() {
        return `Produk ${this.name} harus disimpan pada kondisi ${this.#storageCondition}`;
    }
}

module.exports = FoodProduct;
