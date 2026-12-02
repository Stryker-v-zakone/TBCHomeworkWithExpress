const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'title is required'], trim: true },
    description: { type: String, trim: true, default: '' },
    technologies: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    year: {
      type: Number,
      min: [1900, 'year must be >= 1900'],
      max: [3000, 'year must be <= 3000'],
      validate: {
        validator: Number.isInteger,
        message: 'year must be an integer',
      },
      default: () => new Date().getFullYear(),
    },
    githubUrl: { type: String, trim: true, default: '' },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model('Project', projectSchema);
