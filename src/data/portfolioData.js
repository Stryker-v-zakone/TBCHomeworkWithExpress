/**
 * Sample user, projects, and skills data for the Express backend.
 */

const user = {
  id: 1,
  firstName: 'მიხეილ',
  lastName: 'საგრადიანი',
  age: 23,
  role: 'Backend Developer',
  email: 'mikheil.sagradiani@example.com',
  location: 'Tbilisi, Georgia',
  bio: 'Node.js and Express.js developer focused on building clean RESTful APIs.',
};

const projects = [
  {
    id: 1,
    title: 'Task Manager API',
    description: 'REST API for managing daily tasks with user authentication and status filtering.',
    technologies: ['Node.js', 'Express.js', 'PostgreSQL'],
    year: 2026,
    githubUrl: 'https://github.com/example/task-manager-api',
  },
  {
    id: 2,
    title: 'E-Commerce Backend',
    description: 'Backend service supporting product catalog, shopping cart, and order processing.',
    technologies: ['Node.js', 'Express.js', 'MongoDB'],
    year: 2025,
    githubUrl: 'https://github.com/example/ecommerce-backend',
  },
  {
    id: 3,
    title: 'Weather Dashboard Proxy',
    description: 'Lightweight Express server caching third-party weather forecasts.',
    technologies: ['Express.js', 'Redis', 'Axios'],
    year: 2025,
    githubUrl: 'https://github.com/example/weather-proxy',
  },
];

const skills = {
  languages: ['JavaScript', 'TypeScript', 'SQL'],
  frameworks: ['Express.js', 'Node.js'],
  databases: ['PostgreSQL', 'MongoDB'],
  tools: ['Git', 'Docker', 'Postman'],
};

module.exports = {
  user,
  projects,
  skills,
};
