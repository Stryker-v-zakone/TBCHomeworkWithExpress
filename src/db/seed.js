const { user, projects, skills } = require('../data/portfolioData');
const User = require('../models/User');
const Project = require('../models/Project');
const Skill = require('../models/Skill');
const { connectDB, disconnectDB } = require('./connection');

/**
 * Converts legacy portfolio seed data into Mongoose-ready documents.
 */
function buildSeedDocuments() {
  const { id: _userId, ...userDoc } = user;
  const projectDocs = projects.map(({ id: _projectId, ...projectDoc }) => projectDoc);
  const skillDocs = Object.entries(skills).flatMap(([category, items]) =>
    items.map((name) => ({ name, category })),
  );

  return { userDoc, projectDocs, skillDocs };
}

/**
 * Seeds MongoDB with initial portfolio data only when all collections are empty.
 */
async function seedIfEmpty() {
  const [userCount, projectCount, skillCount] = await Promise.all([
    User.countDocuments(),
    Project.countDocuments(),
    Skill.countDocuments(),
  ]);

  if (userCount > 0 || projectCount > 0 || skillCount > 0) {
    return false;
  }

  const { userDoc, projectDocs, skillDocs } = buildSeedDocuments();
  await Promise.all([
    User.create(userDoc),
    Project.insertMany(projectDocs),
    Skill.insertMany(skillDocs),
  ]);

  return true;
}

/**
 * Clears all collections and inserts fresh seed data.
 */
async function resetAndSeed() {
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Skill.deleteMany({}),
  ]);

  const { userDoc, projectDocs, skillDocs } = buildSeedDocuments();
  const [createdUser, createdProjects, createdSkills] = await Promise.all([
    User.create(userDoc),
    Project.insertMany(projectDocs),
    Skill.insertMany(skillDocs),
  ]);

  return {
    users: [createdUser],
    projects: createdProjects,
    skills: createdSkills,
  };
}

if (require.main === module) {
  require('dotenv/config');
  connectDB()
    .then(() => resetAndSeed())
    .then((seeded) => {
      console.log(
        `Seeded MongoDB: ${seeded.users.length} user(s), ${seeded.projects.length} project(s), ${seeded.skills.length} skill(s)`,
      );
      return disconnectDB();
    })
    .catch((err) => {
      console.error('Failed to seed MongoDB:', err);
      process.exitCode = 1;
    });
}

module.exports = { buildSeedDocuments, seedIfEmpty, resetAndSeed };
