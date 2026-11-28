import { afterEach, describe, expect, it, vi } from 'vitest';
import { deregisterService, registerService } from '../src/services/service-a/consul.js';

describe('Service A Consul integration', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should register Service A with Consul', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    } as Response);

    vi.stubGlobal('fetch', fetchMock);

    await registerService({
      consulAddress: 'http://127.0.0.1:8500/',
      serviceId: 'service-a',
      serviceName: 'service-a',
      serviceAddress: '127.0.0.1',
      servicePort: 3102,
      healthCheckAddress: 'host.docker.internal',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:8500/v1/agent/service/register',
      expect.objectContaining({
        method: 'PUT',
      }),
    );

    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const body = JSON.parse(request.body as string);

    expect(body).toMatchObject({
      ID: 'service-a',
      Name: 'service-a',
      Address: '127.0.0.1',
      Port: 3102,
      Check: {
        HTTP: 'http://host.docker.internal:3102/health',
        Interval: '10s',
        Timeout: '2s',
        DeregisterCriticalServiceAfter: '1m',
      },
    });
  });

  it('should deregister Service A from Consul', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    } as Response);

    vi.stubGlobal('fetch', fetchMock);

    await deregisterService('http://127.0.0.1:8500', 'service-a');

    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:8500/v1/agent/service/deregister/service-a',
      {
        method: 'PUT',
      },
    );
  });

  it('should throw an error when Consul registration fails', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
    } as Response);

    vi.stubGlobal('fetch', fetchMock);

    await expect(
      registerService({
        consulAddress: 'http://127.0.0.1:8500',
        serviceId: 'service-a',
        serviceName: 'service-a',
        serviceAddress: '127.0.0.1',
        servicePort: 3102,
        healthCheckAddress: 'host.docker.internal',
      }),
    ).rejects.toThrow('Consul registration failed with status 500');
  });
});
