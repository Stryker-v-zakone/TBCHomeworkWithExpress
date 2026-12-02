const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'name is required'], trim: true },
    category: { type: String, required: [true, 'category is required'], trim: true },
    level: { type: String, trim: true, default: 'Intermediate' },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model('Skill', skillSchema);
