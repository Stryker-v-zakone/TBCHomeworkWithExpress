const express = require('express');
const { user, projects, skills } = require('./data/portfolioData');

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

// 1. GET /user - returns information about the user
app.get('/user', (req, res) => {
  res.status(200).json(user);
});

// 2. GET /projects - returns an array of projects
app.get('/projects', (req, res) => {
  res.status(200).json(projects);
});

// 3. GET /skills - custom GET endpoint returning technical skills
app.get('/skills', (req, res) => {
  res.status(200).json(skills);
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    availableRoutes: ['/user', '/projects', '/skills'],
  });
});

module.exports = app;
