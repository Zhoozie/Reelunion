import { createApp } from './app.js';

const context = createApp();
const { app, config, close } = context;

try {
  const address = await app.listen({
    port: config.port,
    host: config.host,
  });
  app.log.info(`Server started at ${address}`);

  const shutdown = async (signal: string) => {
    app.log.info(`${signal} received, shutting down gracefully...`);
    try {
      await close();
      process.exit(0);
    } catch (error) {
      app.log.error(error, 'Graceful shutdown failed');
      process.exit(1);
    }
  };

  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
