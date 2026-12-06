const { DataTypes } = require("sequelize");
module.exports = db => db.define("AccountAccess", {
  userId: { type: DataTypes.INTEGER, primaryKey: true },
  birthDate: { type: DataTypes.DATEONLY, allowNull: false },
  guardianEmail: { type: DataTypes.STRING(254), allowNull: true },
  status: { type: DataTypes.STRING(20), allowNull: false },
  requestId: { type: DataTypes.UUID, allowNull: false, unique: true },
  codeHash: { type: DataTypes.STRING(64), allowNull: true },
  codeExpiresAt: { type: DataTypes.DATE, allowNull: true },
  sentAt: { type: DataTypes.DATE, allowNull: true },
  windowStart: { type: DataTypes.DATE, allowNull: true },
  sendCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  purpose: { type: DataTypes.STRING(10), allowNull: true },
});
