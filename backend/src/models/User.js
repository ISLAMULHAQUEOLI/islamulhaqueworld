const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  user_id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  school_id: {
    type: DataTypes.UUID,
    allowNull: true, // Null for super_admin
    references: {
      model: 'schools',
      key: 'school_id',
    },
    onDelete: 'CASCADE',
  },
  username: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      isEmail: true,
    },
  },
  password_hash: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM(
      'super_admin',
      'school_admin',
      'teacher',
      'student',
      'parent',
      'accountant',
      'librarian',
      'receptionist'
    ),
    allowNull: false,
  },
  first_name: {
    type: DataTypes.STRING(100),
  },
  last_name: {
    type: DataTypes.STRING(100),
  },
  phone: {
    type: DataTypes.STRING(20),
  },
  avatar_url: {
    type: DataTypes.TEXT,
  },
  date_of_birth: {
    type: DataTypes.DATEONLY,
  },
  gender: {
    type: DataTypes.ENUM('male', 'female', 'other'),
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
  postal_code: {
    type: DataTypes.STRING(20),
  },
  emergency_contact: {
    type: DataTypes.STRING(20),
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'suspended'),
    defaultValue: 'active',
  },
  last_login_at: {
    type: DataTypes.DATE,
  },
  email_verified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'users',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      fields: ['school_id'],
    },
    {
      fields: ['email'],
    },
    {
      fields: ['username'],
    },
    {
      fields: ['role'],
    },
    {
      unique: true,
      fields: ['school_id', 'email'],
    },
  ],
  hooks: {
    beforeCreate: async (user) => {
      if (user.password_hash && !user.password_hash.startsWith('$2')) {
        user.password_hash = await bcrypt.hash(
          user.password_hash,
          parseInt(process.env.BCRYPT_ROUNDS) || 12
        );
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password_hash') && !user.password_hash.startsWith('$2')) {
        user.password_hash = await bcrypt.hash(
          user.password_hash,
          parseInt(process.env.BCRYPT_ROUNDS) || 12
        );
      }
    },
  },
});

// Instance method to verify password
User.prototype.verifyPassword = async function (password) {
  return await bcrypt.compare(password, this.password_hash);
};

// Instance method to get full name
User.prototype.getFullName = function () {
  return `${this.first_name || ''} ${this.last_name || ''}`.trim();
};

// Instance method to get safe user data (without password)
User.prototype.toSafeObject = function () {
  const user = this.toJSON();
  delete user.password_hash;
  return user;
};

module.exports = User;
