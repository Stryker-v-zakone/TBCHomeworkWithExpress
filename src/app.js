const express = require('express');
const { createStore } = require('./data/store');
const { createUserRouter } = require('./routes/userRoutes');
const { createProjectsRouter } = require('./routes/projectsRoutes');
const { createSkillsRouter } = require('./routes/skillsRoutes');

const app = express();
const store = createStore();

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

app.use('/user', createUserRouter(store));
app.use('/projects', createProjectsRouter(store));
app.use('/skills', createSkillsRouter(store));

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    availableRoutes: ['/user', '/projects', '/skills'],
  });
});

// Handle malformed JSON payloads and unexpected errors
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  return res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

app.resetStore = store.reset;

module.exports = app;
