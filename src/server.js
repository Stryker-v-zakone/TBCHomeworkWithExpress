require('dotenv/config');
const app = require('./app');
const { connectDB, disconnectDB } = require('./db/connection');
const { seedIfEmpty } = require('./db/seed');

const PORT = process.env.PORT || 3000;

async function startServer() {
  await connectDB();
  const seeded = await seedIfEmpty();
  if (seeded) {
    console.log('Seeded MongoDB with initial portfolio data');
  }

  const server = app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
