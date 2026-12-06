
class ExpirationService {

    static getExpirationStatus(daysUntilExpiry) {
        if (daysUntilExpiry < 0) {
            return "Kedaluwarsa";
        }

        if (daysUntilExpiry <= 3) {
            return "Kritis";
        }

        if (daysUntilExpiry <= 7) {
            return "Mendekati Kedaluwarsa";
        }

        return "Aman";
    }

    static getSalesPriority(daysUntilExpiry) {
        if (daysUntilExpiry <= 3) {
            return "Sangat Tinggi";
        }

        if (daysUntilExpiry <= 7) {
            return "Tinggi";
        }

        return "Normal";
    }
}

module.exports = ExpirationService;
