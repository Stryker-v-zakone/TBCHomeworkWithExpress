const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const { user, projects, skills } = require('../src/data/portfolioData');

describe('Express GET endpoints', () => {
  let server;
  let baseUrl;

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

  it('GET / returns API info and available endpoints', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, {
      message: 'Express API is running',
      endpoints: {
        user: '/user',
        projects: '/projects',
        skills: '/skills',
      },
    });
  });

  it('GET /user returns user information', async () => {
    const res = await fetch(`${baseUrl}/user`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.firstName, 'მიხეილ');
    assert.equal(body.lastName, 'საგრადიანი');
    assert.deepEqual(body, user);
  });

  it('GET /projects returns an array of projects', async () => {
    const res = await fetch(`${baseUrl}/projects`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body));
    assert.deepEqual(body, projects);
  });

  it('GET /skills returns technical skills', async () => {
    const res = await fetch(`${baseUrl}/skills`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, skills);
  });

  it('returns 404 for unknown routes', async () => {
    const res = await fetch(`${baseUrl}/unknown`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.deepEqual(body, {
      error: 'Route not found',
      availableRoutes: ['/user', '/projects', '/skills'],
    });
  });
});
