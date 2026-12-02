const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/db/connection');
const { resetAndSeed, seedIfEmpty } = require('../src/db/seed');
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const Skill = require('../src/models/Skill');

describe('Express MongoDB CRUD API', () => {
  let mongoServer;
  let server;
  let baseUrl;
  let seeded;

  async function request(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    let body = options.body;
    if (body !== undefined && typeof body !== 'string') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
      body,
    });
    const data = await res.json();
    return { status: res.status, data };
  }

  before(
    async () => {
      mongoServer = await MongoMemoryServer.create();
      await connectDB(mongoServer.getUri());
      await new Promise((resolve) => {
        server = app.listen(0, () => {
          const { port } = server.address();
          baseUrl = `http://127.0.0.1:${port}`;
          resolve();
        });
      });
    },
    { timeout: 120000 },
  );

  after(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    seeded = await resetAndSeed();
  });

  describe('Base, seeding & error handling', () => {
    it('GET / returns API info and available endpoints', async () => {
      const { status, data } = await request('/');
      assert.equal(status, 200);
      assert.deepEqual(data, {
        message: 'Express API is running',
        endpoints: {
          user: '/user',
          projects: '/projects',
          skills: '/skills',
        },
      });
    });

    it('seedIfEmpty populates empty DB once and skips when data exists', async () => {
      assert.equal(await seedIfEmpty(), false);
      await Promise.all([
        User.deleteMany({}),
        Project.deleteMany({}),
        Skill.deleteMany({}),
      ]);
      assert.equal(await seedIfEmpty(), true);
      assert.equal(await User.countDocuments(), 1);
      assert.equal(await Project.countDocuments(), 3);
      assert.equal(await Skill.countDocuments(), 10);
    });

    it('returns 404 for unknown routes and 400 for malformed JSON', async () => {
      const notFound = await request('/unknown');
      assert.equal(notFound.status, 404);
      assert.deepEqual(notFound.data, {
        error: 'Route not found',
        availableRoutes: ['/user', '/projects', '/skills'],
      });

      const malformed = await request('/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{ invalid json',
      });
      assert.equal(malformed.status, 400);
      assert.equal(malformed.data.error, 'Invalid JSON payload');
    });
  });

  describe('/user MongoDB CRUD', () => {
    it('GET /user and GET /user/:id read from MongoDB and validate ids', async () => {
      const list = await request('/user');
      assert.equal(list.status, 200);
      assert.equal(list.data.length, 1);
      assert.equal(list.data[0].firstName, 'მიხეილ');

      const userId = seeded.users[0]._id.toString();
      const single = await request(`/user/${userId}`);
      assert.equal(single.status, 200);
      assert.equal(single.data._id, userId);

      const missingId = new mongoose.Types.ObjectId().toString();
      assert.equal((await request(`/user/${missingId}`)).status, 404);
      assert.equal((await request('/user/not-an-object-id')).status, 400);
    });

    it('POST /user persists a new user in MongoDB and validates input', async () => {
      const bad = await request('/user', {
        method: 'POST',
        body: { firstName: 'Giorgi' },
      });
      assert.equal(bad.status, 400);

      const created = await request('/user', {
        method: 'POST',
        body: {
          firstName: 'გიორგი',
          lastName: 'ბერიძე',
          age: 26,
          role: 'Fullstack Developer',
          email: 'GIORGI@EXAMPLE.COM',
        },
      });
      assert.equal(created.status, 201);
      assert.ok(created.data._id);
      assert.equal(created.data.email, 'giorgi@example.com');

      const all = await request('/user');
      assert.equal(all.data.length, 2);
    });

    it('PUT /user/:id replaces user and PATCH /user/:id partially updates user', async () => {
      const userId = seeded.users[0]._id.toString();

      const replaced = await request(`/user/${userId}`, {
        method: 'PUT',
        body: {
          firstName: 'ნინო',
          lastName: 'კაპანაძე',
          age: 24,
        },
      });
      assert.equal(replaced.status, 200);
      assert.equal(replaced.data.firstName, 'ნინო');
      assert.equal(replaced.data.role, '');

      const patched = await request(`/user/${userId}`, {
        method: 'PATCH',
        body: { role: 'Senior Backend Engineer', age: 25 },
      });
      assert.equal(patched.status, 200);
      assert.equal(patched.data.firstName, 'ნინო');
      assert.equal(patched.data.role, 'Senior Backend Engineer');
      assert.equal(patched.data.age, 25);

      assert.equal((await request(`/user/${userId}`, { method: 'PATCH', body: {} })).status, 400);
    });

    it('DELETE /user/:id removes user from MongoDB', async () => {
      const userId = seeded.users[0]._id.toString();
      const deleted = await request(`/user/${userId}`, { method: 'DELETE' });
      assert.equal(deleted.status, 200);
      assert.equal(deleted.data.data._id, userId);

      assert.equal((await request(`/user/${userId}`)).status, 404);
      assert.equal((await request(`/user/${userId}`, { method: 'DELETE' })).status, 404);
    });
  });

  describe('/projects MongoDB CRUD', () => {
    it('GET /projects and GET /projects/:id read projects and handle errors', async () => {
      const list = await request('/projects');
      assert.equal(list.status, 200);
      assert.equal(list.data.length, 3);

      const projectId = seeded.projects[1]._id.toString();
      const single = await request(`/projects/${projectId}`);
      assert.equal(single.status, 200);
      assert.equal(single.data.title, 'E-Commerce Backend');

      const missingId = new mongoose.Types.ObjectId().toString();
      assert.equal((await request(`/projects/${missingId}`)).status, 404);
      assert.equal((await request('/projects/bad-id')).status, 400);
    });

    it('POST /projects creates a new project in MongoDB', async () => {
      const bad = await request('/projects', {
        method: 'POST',
        body: { description: 'Missing title' },
      });
      assert.equal(bad.status, 400);

      const created = await request('/projects', {
        method: 'POST',
        body: {
          title: 'Chat WebSocket Server',
          description: 'Real-time messaging API',
          technologies: ['Node.js', 'WebSockets'],
          year: 2026,
        },
      });
      assert.equal(created.status, 201);
      assert.ok(created.data._id);
      assert.equal(created.data.title, 'Chat WebSocket Server');

      const list = await request('/projects');
      assert.equal(list.data.length, 4);
    });

    it('PUT /projects/:id and PATCH /projects/:id update project in MongoDB', async () => {
      const projectId = seeded.projects[0]._id.toString();

      const replaced = await request(`/projects/${projectId}`, {
        method: 'PUT',
        body: {
          title: 'Updated Task API',
          technologies: ['Express.js', 'MongoDB'],
          year: 2026,
        },
      });
      assert.equal(replaced.status, 200);
      assert.equal(replaced.data.title, 'Updated Task API');
      assert.equal(replaced.data.description, '');

      const patched = await request(`/projects/${projectId}`, {
        method: 'PATCH',
        body: { description: 'Added Mongoose persistence' },
      });
      assert.equal(patched.status, 200);
      assert.equal(patched.data.title, 'Updated Task API');
      assert.equal(patched.data.description, 'Added Mongoose persistence');

      const missingId = new mongoose.Types.ObjectId().toString();
      assert.equal(
        (await request(`/projects/${missingId}`, { method: 'PATCH', body: { title: 'X' } })).status,
        404,
      );
    });

    it('DELETE /projects/:id removes project from MongoDB', async () => {
      const projectId = seeded.projects[2]._id.toString();
      const deleted = await request(`/projects/${projectId}`, { method: 'DELETE' });
      assert.equal(deleted.status, 200);
      assert.equal(deleted.data.data._id, projectId);

      assert.equal((await request(`/projects/${projectId}`)).status, 404);
      assert.equal((await request(`/projects/${projectId}`, { method: 'DELETE' })).status, 404);
    });
  });

  describe('/skills MongoDB CRUD', () => {
    it('GET /skills supports listing all skills, filtering by category, and GET /:id', async () => {
      const all = await request('/skills');
      assert.equal(all.status, 200);
      assert.equal(all.data.length, 10);

      const languages = await request('/skills?category=languages');
      assert.equal(languages.status, 200);
      assert.equal(languages.data.length, 3);
      assert.ok(languages.data.every((item) => item.category === 'languages'));

      const skillId = seeded.skills[0]._id.toString();
      const single = await request(`/skills/${skillId}`);
      assert.equal(single.status, 200);
      assert.equal(single.data._id, skillId);

      assert.equal((await request('/skills/bad-id')).status, 400);
    });

    it('POST /skills creates a skill in MongoDB and validates required fields', async () => {
      const bad = await request('/skills', {
        method: 'POST',
        body: { name: 'Python' },
      });
      assert.equal(bad.status, 400);

      const created = await request('/skills', {
        method: 'POST',
        body: {
          name: 'Mongoose',
          category: 'databases',
          level: 'Advanced',
        },
      });
      assert.equal(created.status, 201);
      assert.equal(created.data.name, 'Mongoose');
      assert.equal(created.data.category, 'databases');
      assert.equal(created.data.level, 'Advanced');
    });

    it('PUT /skills/:id and PATCH /skills/:id update skill in MongoDB', async () => {
      const skillId = seeded.skills[0]._id.toString();

      const replaced = await request(`/skills/${skillId}`, {
        method: 'PUT',
        body: {
          name: 'TypeScript',
          category: 'languages',
        },
      });
      assert.equal(replaced.status, 200);
      assert.equal(replaced.data.name, 'TypeScript');
      assert.equal(replaced.data.level, 'Intermediate');

      const patched = await request(`/skills/${skillId}`, {
        method: 'PATCH',
        body: { level: 'Expert' },
      });
      assert.equal(patched.status, 200);
      assert.equal(patched.data.name, 'TypeScript');
      assert.equal(patched.data.level, 'Expert');
    });

    it('DELETE /skills/:id removes skill from MongoDB', async () => {
      const skillId = seeded.skills[0]._id.toString();
      const deleted = await request(`/skills/${skillId}`, { method: 'DELETE' });
      assert.equal(deleted.status, 200);
      assert.equal(deleted.data.data._id, skillId);

      assert.equal((await request(`/skills/${skillId}`)).status, 404);
      assert.equal((await request(`/skills/${skillId}`, { method: 'DELETE' })).status, 404);
    });
  });
});
