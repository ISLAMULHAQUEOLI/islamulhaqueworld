const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const School = sequelize.define('School', {
  school_id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  school_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  school_code: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
  },
  subdomain: {
    type: DataTypes.STRING(100),
    unique: true,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    },
  },
  phone: {
    type: DataTypes.STRING(20),
  },
  address: {
    type: DataTypes.TEXT,
  },
  city: {
    type: DataTypes.STRING(100),
  },
  state: {
    type: DataTypes.STRING(100),
  },
  country: {
    type: DataTypes.STRING(100),
  },
  postal_code: {
    type: DataTypes.STRING(20),
  },
  logo_url: {
    type: DataTypes.TEXT,
  },
  website: {
    type: DataTypes.STRING(255),
  },
  established_date: {
    type: DataTypes.DATEONLY,
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'suspended'),
    defaultValue: 'active',
  },
  subscription_plan: {
    type: DataTypes.STRING(50),
    defaultValue: 'basic',
  },
  subscription_expires_at: {
    type: DataTypes.DATE,
  },
}, {
  tableName: 'schools',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      fields: ['school_code'],
    },
    {
      fields: ['subdomain'],
    },
    {
      fields: ['status'],
    },
  ],
});

module.exports = School;
