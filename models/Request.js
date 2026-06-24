const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'ФИО обязательно для заполнения.'],
      trim: true,
      minlength: [2, 'ФИО должно содержать минимум 2 символа.'],
      maxlength: [120, 'ФИО не должно быть длиннее 120 символов.']
    },
    phone: {
      type: String,
      required: [true, 'Номер телефона обязателен для заполнения.'],
      trim: true,
      validate: {
        validator(value) {
          const digitsOnly = String(value).replace(/\D/g, '');
          return digitsOnly.length >= 10 && digitsOnly.length <= 15;
        },
        message: 'Укажите корректный номер телефона.'
      }
    },
    problem: {
      type: String,
      trim: true,
      maxlength: [1000, 'Описание проблемы не должно быть длиннее 1000 символов.'],
      default: ''
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Request', requestSchema);
