import Fastify, { type FastifyInstance } from 'fastify';
import type { ServiceConsumer } from '../consumer/service-consumer.js';

const excludedHeaders = new Set(['connection', 'content-length', 'host', 'transfer-encoding']);

export const buildGatewayApp = (serviceConsumer: ServiceConsumer): FastifyInstance => {
  const app = Fastify({
    logger: true,
  });

  app.all<{ Params: { serviceName: string; '*': string } }>(
    '/api/:serviceName/*',
    async (request, reply) => {
      const { serviceName } = request.params;
      const upstreamPath = `/${request.params['*']}`;
      const requestUrl = new URL(request.url, 'http://localhost');

      const headers = new Headers();

      for (const [name, value] of Object.entries(request.headers)) {
        if (excludedHeaders.has(name) || value === undefined) {
          continue;
        }

        if (Array.isArray(value)) {
          for (const item of value) {
            headers.append(name, item);
          }
        } else {
          headers.set(name, value);
        }
      }

      let body: BodyInit | undefined;

      if (request.body !== undefined) {
        body = typeof request.body === 'string' ? request.body : JSON.stringify(request.body);
      }

      try {
        const response = await serviceConsumer.request(
          serviceName,
          `${upstreamPath}${requestUrl.search}`,
          {
            method: request.method,
            headers,
            body: request.method === 'GET' || request.method === 'HEAD' ? undefined : body,
          },
        );

        const responseHeaders = new Headers();

        for (const [name, value] of response.headers.entries()) {
          if (!excludedHeaders.has(name)) {
            responseHeaders.set(name, value);
          }
        }

        const responseBody = Buffer.from(await response.arrayBuffer());

        return reply
          .code(response.status)
          .headers(Object.fromEntries(responseHeaders.entries()))
          .send(responseBody);
      } catch (error) {
        app.log.error(error, 'Gateway request failed');

        return reply.code(502).send({
          error: 'Bad Gateway',
          message: 'The requested service is currently unavailable',
        });
      }
    },
  );

  return app;
};
