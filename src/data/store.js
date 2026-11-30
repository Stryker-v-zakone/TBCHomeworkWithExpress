const { user, projects, skills } = require('./portfolioData');

/**
 * Clones seed portfolio data into a mutable in-memory state object.
 */
function createInitialState() {
  const clonedProjects = structuredClone(projects);
  const maxId = clonedProjects.reduce((max, project) => Math.max(max, project.id), 0);

  return {
    user: structuredClone(user),
    projects: clonedProjects,
    skills: structuredClone(skills),
    nextProjectId: maxId + 1,
  };
}

/**
 * Creates an in-memory store for user, projects, and skills data.
 */
function createStore() {
  let state = createInitialState();

  return {
    getUser: () => state.user,
    setUser: (nextUser) => {
      state.user = nextUser;
      return state.user;
    },
    getProjects: () => state.projects,
    allocateProjectId: () => state.nextProjectId++,
    getSkills: () => state.skills,
    setSkills: (nextSkills) => {
      state.skills = nextSkills;
      return state.skills;
    },
    reset: () => {
      state = createInitialState();
    },
  };
}

module.exports = { createStore };
