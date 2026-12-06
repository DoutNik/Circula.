const { DataTypes } = require("sequelize");
module.exports = sequelize => sequelize.define("ConsumerRequest", {
  id: { type: DataTypes.UUID, primaryKey: true },
  kind: { type: DataTypes.STRING(30), allowNull: false },
  email: { type: DataTypes.STRING(254), allowNull: false },
  paymentId: { type: DataTypes.STRING(30), allowNull: true },
  details: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "pending" },
  supportNotifiedAt: { type: DataTypes.DATE, allowNull: true },
  receiptSentAt: { type: DataTypes.DATE, allowNull: true },
}, { indexes: [{ fields: ["status", "createdAt"] }] });
