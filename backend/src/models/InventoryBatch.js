
class InventoryBatch {
    #id;
    #productId;
    #quantity;
    #purchasePrice;
    #sellingPrice;
    #expiryDate;
    #storageCondition;

    constructor(
    id,
    productId,
    quantity,
    purchasePrice,
    sellingPrice,
    expiryDate,
    storageCondition
    ) {
        this.#id = id;
        this.#productId = productId;
        this.#quantity = Number(quantity);
        this.#purchasePrice = Number(purchasePrice);
        this.#sellingPrice = Number(sellingPrice);
        this.#expiryDate = new Date(expiryDate);
        this.#storageCondition = storageCondition;
    }
    get id() {
        return this.#id;
    }

    get quantity() {
        return this.#quantity;
    }

    get expiryDate() {
        return this.#expiryDate;
    }

    get sellingPrice() {
        return this.#sellingPrice;
    }

    reduceStock(amount) {
        if (!Number.isInteger(amount) || amount <= 0) {
            throw new Error("Jumlah pengurangan harus bilangan positif");
        }

        if (amount > this.#quantity) {
            throw new Error("Stok tidak mencukupi");
        }

        this.#quantity -= amount;
    }

    getDaysUntilExpiry() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const expiry = new Date(this.#expiryDate);
        expiry.setHours(0, 0, 0, 0);

        return Math.ceil(
            (expiry - today) / (1000 * 60 * 60 * 24)
        );
    }

    getPotentialLoss() {
        return this.#quantity * this.#purchasePrice;
    }
}

module.exports = InventoryBatch;
