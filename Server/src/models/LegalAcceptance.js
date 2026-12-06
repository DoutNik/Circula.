const { DataTypes } = require("sequelize");
module.exports = sequelize => sequelize.define("LegalAcceptance", {
  userId: { type: DataTypes.INTEGER, primaryKey: true },
  version: { type: DataTypes.STRING(30), primaryKey: true },
  acceptedAt: { type: DataTypes.DATE, allowNull: false },
}, { updatedAt: false });
