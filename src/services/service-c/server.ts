import { buildApp } from './app.js';
import { deregisterService, registerService } from './consul.js';

const port = Number(process.env.SERVICE_C_PORT ?? 3104);
const serviceAddress = process.env.SERVICE_C_ADDRESS ?? 'host.docker.internal';
const consulAddress = process.env.CONSUL_ADDRESS ?? 'http://127.0.0.1:8500';
const serviceId = 'service-c';
const serviceName = 'service-c';

const app = buildApp();

let isRegistered = false;
let isShuttingDown = false;

const start = async (): Promise<void> => {
  try {
    await app.listen({
      port,
      host: '0.0.0.0',
    });

    await registerService({
      consulAddress,
      serviceId,
      serviceName,
      serviceAddress: '127.0.0.1',
      servicePort: port,
      healthCheckAddress: serviceAddress,
    });

    isRegistered = true;

    app.log.info(`Service C registered at ${serviceAddress}:${port}`);
  } catch (error) {
    app.log.error(error);
    await app.close();
    process.exitCode = 1;
  }
};

const shutdown = async (signal: string): Promise<void> => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  app.log.info(`Received ${signal}, shutting down Service C`);

  try {
    if (isRegistered) {
      await deregisterService(consulAddress, serviceId);
      isRegistered = false;
      app.log.info('Service C deregistered from Consul');
    }

    await app.close();
    app.log.info('Service C stopped successfully');
  } catch (error) {
    app.log.error(error);
    process.exitCode = 1;
  }
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

void start();
