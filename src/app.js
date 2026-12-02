const express = require('express');
const { createUserRouter } = require('./routes/userRoutes');
const { createProjectsRouter } = require('./routes/projectsRoutes');
const { createSkillsRouter } = require('./routes/skillsRoutes');

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Express API is running',
    endpoints: {
      user: '/user',
      projects: '/projects',
      skills: '/skills',
    },
  });
});

app.use('/user', createUserRouter());
app.use('/projects', createProjectsRouter());
app.use('/skills', createSkillsRouter());

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    availableRoutes: ['/user', '/projects', '/skills'],
  });
});

// Handle malformed JSON, Mongoose validation/cast errors, and unexpected errors
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  if (err && err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map((item) => item.message)
      .join(', ');
    return res.status(400).json({ error: message || 'Validation failed' });
  }
  if (err && err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid identifier or field value' });
  }
  return res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

module.exports = app;
