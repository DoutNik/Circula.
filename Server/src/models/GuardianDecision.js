const { DataTypes } = require("sequelize");
module.exports = db => db.define("GuardianDecision", {
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  guardianEmail: { type: DataTypes.STRING(254), allowNull: false },
  guardianName: { type: DataTypes.STRING(120), allowNull: false },
  relationship: { type: DataTypes.STRING(20), allowNull: false },
  decision: { type: DataTypes.STRING(10), allowNull: false },
  termsVersion: { type: DataTypes.STRING(30), allowNull: false },
}, { updatedAt: false, indexes: [{ fields: ["userId"] }] });
