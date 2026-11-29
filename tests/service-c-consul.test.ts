import { afterEach, describe, expect, it, vi } from 'vitest';
import { deregisterService, registerService } from '../src/services/service-c/consul.js';

describe('Service C Consul integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should register Service C with Consul', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));

    await registerService({
      consulAddress: 'http://127.0.0.1:8500/',
      serviceId: 'service-c',
      serviceName: 'service-c',
      serviceAddress: '127.0.0.1',
      servicePort: 3104,
      healthCheckAddress: 'host.docker.internal',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:8500/v1/agent/service/register',
      expect.objectContaining({
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
      }),
    );

    const requestOptions = fetchMock.mock.calls[0][1];
    const body = JSON.parse(requestOptions?.body as string);

    expect(body).toMatchObject({
      ID: 'service-c',
      Name: 'service-c',
      Address: '127.0.0.1',
      Port: 3104,
      Check: {
        HTTP: 'http://host.docker.internal:3104/health',
        Interval: '10s',
        Timeout: '2s',
        DeregisterCriticalServiceAfter: '1m',
      },
    });
  });

  it('should deregister Service C from Consul', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));

    await deregisterService('http://127.0.0.1:8500/', 'service-c');

    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:8500/v1/agent/service/deregister/service-c',
      {
        method: 'PUT',
      },
    );
  });

  it('should throw an error when Consul registration fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 500 }));

    await expect(
      registerService({
        consulAddress: 'http://127.0.0.1:8500',
        serviceId: 'service-c',
        serviceName: 'service-c',
        serviceAddress: '127.0.0.1',
        servicePort: 3104,
        healthCheckAddress: 'host.docker.internal',
      }),
    ).rejects.toThrow('Consul registration failed with status 500');
  });

  it('should throw an error when Consul deregistration fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 500 }));

    await expect(deregisterService('http://127.0.0.1:8500', 'service-c')).rejects.toThrow(
      'Consul deregistration failed with status 500',
    );
  });
});
