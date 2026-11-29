import { ConsulClient } from '../discovery/consul-client.js';
import { ServiceConsumer } from '../consumer/service-consumer.js';
import { buildGatewayApp } from './app.js';

const port = Number(process.env.GATEWAY_PORT ?? 3110);
const host = process.env.GATEWAY_HOST ?? '0.0.0.0';
const consulAddress = process.env.CONSUL_ADDRESS ?? 'http://127.0.0.1:8500';

const consulClient = new ConsulClient(consulAddress);
const serviceConsumer = new ServiceConsumer(consulClient);
const app = buildGatewayApp(serviceConsumer);

let isShuttingDown = false;

const start = async (): Promise<void> => {
  try {
    await app.listen({ port, host });
    app.log.info(`API Gateway is listening on ${host}:${port}`);
  } catch (error) {
    app.log.error(error, 'Failed to start API Gateway');
    process.exitCode = 1;
  }
};

const shutdown = async (signal: string): Promise<void> => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  app.log.info(`Received ${signal}, shutting down API Gateway`);

  try {
    await app.close();
    app.log.info('API Gateway stopped successfully');
  } catch (error) {
    app.log.error(error, 'Failed to stop API Gateway');
    process.exitCode = 1;
  }
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

void start();
