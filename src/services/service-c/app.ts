import Fastify, { type FastifyInstance } from 'fastify';

export const buildApp = (): FastifyInstance => {
  const app = Fastify({
    logger: true,
  });

  app.get('/info', async () => ({
    service: 'service-c',
    timestamp: new Date().toISOString(),
  }));

  app.get('/health', async () => ({
    status: 'ok',
  }));

  return app;
};
