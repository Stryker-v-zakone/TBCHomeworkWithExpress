const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const { user, projects, skills } = require('../src/data/portfolioData');

describe('Express API endpoints and CRUD operations', () => {
  let server;
  let baseUrl;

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

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  beforeEach(() => {
    app.resetStore();
  });

  describe('Base & GET endpoints', () => {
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

    it('GET /user returns user information', async () => {
      const { status, data } = await request('/user');
      assert.equal(status, 200);
      assert.equal(data.firstName, 'მიხეილ');
      assert.equal(data.lastName, 'საგრადიანი');
      assert.deepEqual(data, user);
    });

    it('GET /projects returns an array of projects', async () => {
      const { status, data } = await request('/projects');
      assert.equal(status, 200);
      assert.ok(Array.isArray(data));
      assert.deepEqual(data, projects);
    });

    it('GET /skills returns technical skills', async () => {
      const { status, data } = await request('/skills');
      assert.equal(status, 200);
      assert.deepEqual(data, skills);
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

  describe('/user CRUD', () => {
    it('supports GET by id and validates id', async () => {
      const valid = await request('/user/1');
      assert.equal(valid.status, 200);
      assert.deepEqual(valid.data, user);

      const missing = await request('/user/99');
      assert.equal(missing.status, 404);

      const invalid = await request('/user/abc');
      assert.equal(invalid.status, 400);
    });

    it('POST /user creates or updates the user and validates input', async () => {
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
        },
      });
      assert.equal(created.status, 201);
      assert.equal(created.data.id, 1);
      assert.equal(created.data.firstName, 'გიორგი');
      assert.equal(created.data.role, 'Fullstack Developer');
    });

    it('PUT /user replaces user and PATCH /user partially updates user', async () => {
      const replaced = await request('/user', {
        method: 'PUT',
        body: {
          firstName: 'ნინო',
          lastName: 'კაპანაძე',
          age: 24,
        },
      });
      assert.equal(replaced.status, 200);
      assert.deepEqual(replaced.data, {
        id: 1,
        firstName: 'ნინო',
        lastName: 'კაპანაძე',
        age: 24,
      });

      const patched = await request('/user/1', {
        method: 'PATCH',
        body: { role: 'Senior Backend Engineer', age: 25 },
      });
      assert.equal(patched.status, 200);
      assert.equal(patched.data.firstName, 'ნინო');
      assert.equal(patched.data.role, 'Senior Backend Engineer');
      assert.equal(patched.data.age, 25);

      const emptyPatch = await request('/user', {
        method: 'PATCH',
        body: {},
      });
      assert.equal(emptyPatch.status, 400);
    });

    it('DELETE /user removes user, subsequent ops return 404, POST recreates it', async () => {
      const deleted = await request('/user', { method: 'DELETE' });
      assert.equal(deleted.status, 200);
      assert.equal(deleted.data.user.id, 1);

      assert.equal((await request('/user')).status, 404);
      assert.equal(
        (await request('/user', { method: 'PUT', body: { firstName: 'A', lastName: 'B' } })).status,
        404,
      );
      assert.equal(
        (await request('/user', { method: 'PATCH', body: { role: 'Dev' } })).status,
        404,
      );
      assert.equal((await request('/user', { method: 'DELETE' })).status, 404);

      const recreated = await request('/user', {
        method: 'POST',
        body: { firstName: 'მიხეილ', lastName: 'საგრადიანი' },
      });
      assert.equal(recreated.status, 201);
      assert.equal(recreated.data.id, 1);
    });
  });

  describe('/projects CRUD', () => {
    it('GET /projects/:id returns a single project and handles errors', async () => {
      const ok = await request('/projects/2');
      assert.equal(ok.status, 200);
      assert.deepEqual(ok.data, projects[1]);

      assert.equal((await request('/projects/999')).status, 404);
      assert.equal((await request('/projects/not-a-number')).status, 400);
    });

    it('POST /projects creates a new project with incremented id', async () => {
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
      assert.equal(created.data.id, 4);
      assert.equal(created.data.title, 'Chat WebSocket Server');

      const list = await request('/projects');
      assert.equal(list.data.length, 4);
    });

    it('PUT /projects/:id and PATCH /projects/:id update projects correctly', async () => {
      const replaced = await request('/projects/1', {
        method: 'PUT',
        body: {
          title: 'Updated Task API',
          technologies: ['Express.js'],
          year: 2026,
        },
      });
      assert.equal(replaced.status, 200);
      assert.deepEqual(replaced.data, {
        id: 1,
        title: 'Updated Task API',
        description: '',
        technologies: ['Express.js'],
        year: 2026,
        githubUrl: '',
      });

      const patched = await request('/projects/1', {
        method: 'PATCH',
        body: { description: 'Added Swagger docs' },
      });
      assert.equal(patched.status, 200);
      assert.equal(patched.data.title, 'Updated Task API');
      assert.equal(patched.data.description, 'Added Swagger docs');

      assert.equal(
        (await request('/projects/999', { method: 'PATCH', body: { title: 'X' } })).status,
        404,
      );
    });

    it('DELETE /projects/:id removes project and allocates fresh id afterwards', async () => {
      const deleted = await request('/projects/3', { method: 'DELETE' });
      assert.equal(deleted.status, 200);
      assert.equal(deleted.data.project.id, 3);

      assert.equal((await request('/projects/3')).status, 404);
      assert.equal((await request('/projects/3', { method: 'DELETE' })).status, 404);

      const created = await request('/projects', {
        method: 'POST',
        body: { title: 'After Delete Project' },
      });
      assert.equal(created.status, 201);
      assert.equal(created.data.id, 4);
    });
  });

  describe('/skills CRUD', () => {
    it('GET /skills/:category returns category array or 404', async () => {
      const ok = await request('/skills/languages');
      assert.equal(ok.status, 200);
      assert.deepEqual(ok.data, skills.languages);

      assert.equal((await request('/skills/unknown')).status, 404);
    });

    it('POST /skills and POST /skills/:category add new skills and reject unsafe keys', async () => {
      const byCategoryField = await request('/skills', {
        method: 'POST',
        body: { category: 'languages', skill: 'Python' },
      });
      assert.equal(byCategoryField.status, 201);
      assert.ok(byCategoryField.data.languages.includes('Python'));

      const byMap = await request('/skills', {
        method: 'POST',
        body: { cloud: ['AWS', 'GCP'] },
      });
      assert.equal(byMap.status, 201);
      assert.deepEqual(byMap.data.cloud, ['AWS', 'GCP']);

      const byParam = await request('/skills/tools', {
        method: 'POST',
        body: { skill: 'Insomnia' },
      });
      assert.equal(byParam.status, 201);
      assert.ok(byParam.data.skills.includes('Insomnia'));

      const unsafe = await request('/skills', {
        method: 'POST',
        body: { category: 'constructor', skill: 'bad' },
      });
      assert.equal(unsafe.status, 400);
    });

    it('PUT and PATCH update full skills object or individual categories', async () => {
      const patchedCategory = await request('/skills/languages', {
        method: 'PATCH',
        body: { oldSkill: 'SQL', newSkill: 'PostgreSQL' },
      });
      assert.equal(patchedCategory.status, 200);
      assert.deepEqual(patchedCategory.data.skills, ['JavaScript', 'TypeScript', 'PostgreSQL']);

      const missingOldSkill = await request('/skills/languages', {
        method: 'PATCH',
        body: { oldSkill: 'COBOL', newSkill: 'Rust' },
      });
      assert.equal(missingOldSkill.status, 404);

      const patchedAll = await request('/skills', {
        method: 'PATCH',
        body: { frameworks: ['Express.js', 'Fastify'] },
      });
      assert.equal(patchedAll.status, 200);
      assert.deepEqual(patchedAll.data.frameworks, ['Express.js', 'Fastify']);

      const replacedCategory = await request('/skills/databases', {
        method: 'PUT',
        body: ['Redis'],
      });
      assert.equal(replacedCategory.status, 200);
      assert.deepEqual(replacedCategory.data.skills, ['Redis']);

      const replacedAll = await request('/skills', {
        method: 'PUT',
        body: { languages: ['Go', 'Rust'] },
      });
      assert.equal(replacedAll.status, 200);
      assert.deepEqual(replacedAll.data, { languages: ['Go', 'Rust'] });
    });

    it('DELETE removes individual skill, category, or all skills', async () => {
      const delItem = await request('/skills/tools/Docker', { method: 'DELETE' });
      assert.equal(delItem.status, 200);
      assert.deepEqual(delItem.data.skills.tools, ['Git', 'Postman']);

      assert.equal((await request('/skills/tools/Docker', { method: 'DELETE' })).status, 404);

      const delCategory = await request('/skills/tools', { method: 'DELETE' });
      assert.equal(delCategory.status, 200);
      assert.equal((await request('/skills/tools')).status, 404);

      const delAll = await request('/skills', { method: 'DELETE' });
      assert.equal(delAll.status, 200);
      assert.deepEqual((await request('/skills')).data, {});

      assert.equal((await request('/skills', { method: 'DELETE' })).status, 404);
    });
  });
});
