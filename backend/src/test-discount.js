
const DiscountService = require("./services/DiscountService");

const discountService = new DiscountService();

console.log("=== PENGUJIAN DISCOUNT SERVICE ===");

// Test 1: Produk normal
try {
    const result = discountService.calculate(12000, 14);
    console.log("Test 1 - Normal Discount:", result);
} catch (error) {
    console.log("Test 1 Gagal:", error.message);
}

// Test 2: Produk mendekati kedaluwarsa
try {
    const result = discountService.calculate(12000, 3);
    console.log("Test 2 - Expiring Discount:", result);
} catch (error) {
    console.log("Test 2 Gagal:", error.message);
}

// Test 3: Produk sudah kedaluwarsa
try {
    const result = discountService.calculate(12000, -1);
    console.log("Test 3 Gagal: Produk seharusnya ditolak");
} catch (error) {
    console.log("Test 3 - Expired Product:", error.message);
}
// Test 4: Produk tersisa 7 hari
try {
    const result = discountService.calculate(12000, 7);
    console.log("Test 4 - 7 Days Discount:", result);
} catch (error) {
    console.log("Test 4 Gagal:", error.message);
}

// Test 5: Produk kedaluwarsa hari ini
try {
    const result = discountService.calculate(12000, 0);
    console.log("Test 5 - Expiry Today Discount:", result);
} catch (error) {
    console.log("Test 5 Gagal:", error.message);
}