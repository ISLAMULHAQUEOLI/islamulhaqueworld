const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Student = sequelize.define('Student', {
  student_id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  school_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'schools',
      key: 'school_id',
    },
    onDelete: 'CASCADE',
  },
  user_id: {
    type: DataTypes.UUID,
    references: {
      model: 'users',
      key: 'user_id',
    },
    onDelete: 'CASCADE',
  },
  admission_number: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
  },
  roll_number: {
    type: DataTypes.STRING(50),
  },
  class_id: {
    type: DataTypes.UUID,
    references: {
      model: 'classes',
      key: 'class_id',
    },
  },
  section_id: {
    type: DataTypes.UUID,
    references: {
      model: 'sections',
      key: 'section_id',
    },
  },
  admission_date: {
    type: DataTypes.DATEONLY,
  },
  blood_group: {
    type: DataTypes.STRING(10),
  },
  religion: {
    type: DataTypes.STRING(50),
  },
  category: {
    type: DataTypes.STRING(50),
  },
  parent_id: {
    type: DataTypes.UUID,
    references: {
      model: 'users',
      key: 'user_id',
    },
  },
  father_name: {
    type: DataTypes.STRING(100),
  },
  mother_name: {
    type: DataTypes.STRING(100),
  },
  guardian_name: {
    type: DataTypes.STRING(100),
  },
  guardian_phone: {
    type: DataTypes.STRING(20),
  },
  guardian_email: {
    type: DataTypes.STRING(255),
    validate: {
      isEmail: true,
    },
  },
  guardian_address: {
    type: DataTypes.TEXT,
  },
  previous_school: {
    type: DataTypes.STRING(255),
  },
  medical_conditions: {
    type: DataTypes.TEXT,
  },
  allergies: {
    type: DataTypes.TEXT,
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'graduated', 'transferred'),
    defaultValue: 'active',
  },
}, {
  tableName: 'students',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      fields: ['school_id'],
    },
    {
      fields: ['user_id'],
    },
    {
      fields: ['class_id'],
    },
    {
      fields: ['admission_number'],
    },
    {
      fields: ['status'],
    },
  ],
});

module.exports = Student;
