const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  sequelize.define("PremiumPayment", {
    id: { type: DataTypes.STRING, primaryKey: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    status: { type: DataTypes.STRING, allowNull: false },
    amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    refundedAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    currency: { type: DataTypes.STRING(3), allowNull: false },
    grantsPremium: { type: DataTypes.BOOLEAN, allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: true },
    // Preserve grants that predate the ledger until their origin is reconciled.
    preserveExistingPremium: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  }, { indexes: [{ fields: ["userId"] }] });
};
