
const FoodProduct = require("./models/FoodProduct");

const product = new FoodProduct(
    1,
    "Susu UHT",
    1,
    "kotak",
    10,
    "suhu ruang"
);

console.log("Nama:", product.name);
console.log("Stok minimum:", product.minimumStock);
console.log("Stok 5:", product.isLowStock(5));
console.log(product.getStorageInformation());
