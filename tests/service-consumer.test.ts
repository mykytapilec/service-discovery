import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConsulClient, type DiscoveredService } from '../src/discovery/consul-client.js';
import { ServiceConsumer } from '../src/consumer/service-consumer.js';

const serviceInstances: DiscoveredService[] = [
  {
    serviceId: 'service-a-1',
    serviceName: 'service-a',
    address: '127.0.0.1',
    port: 3102,
  },
  {
    serviceId: 'service-a-2',
    serviceName: 'service-a',
    address: '127.0.0.1',
    port: 3104,
  },
];

describe('ServiceConsumer', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should send a GET request to a discovered service instance', async () => {
    const discoverServiceMock = vi.fn().mockResolvedValue([serviceInstances[0]]);
    const fetchMock = vi.fn().mockResolvedValue(new Response('OK'));

    vi.stubGlobal('fetch', fetchMock);

    const consulClient = {
      discoverService: discoverServiceMock,
    } as unknown as ConsulClient;

    const consumer = new ServiceConsumer(consulClient);

    const response = await consumer.request('service-a', '/health');

    expect(discoverServiceMock).toHaveBeenCalledWith('service-a');
    expect(fetchMock).toHaveBeenCalledWith('http://127.0.0.1:3102/health', {
      method: 'GET',
      headers: undefined,
      body: undefined,
      signal: undefined,
    });
    expect(response.status).toBe(200);
  });

  it('should distribute requests using round-robin', async () => {
    const discoverServiceMock = vi.fn().mockResolvedValue(serviceInstances);
    const fetchMock = vi.fn().mockResolvedValue(new Response('OK'));

    vi.stubGlobal('fetch', fetchMock);

    const consulClient = {
      discoverService: discoverServiceMock,
    } as unknown as ConsulClient;

    const consumer = new ServiceConsumer(consulClient);

    await consumer.request('service-a', '/info');
    await consumer.request('service-a', '/info');
    await consumer.request('service-a', '/info');

    expect(fetchMock).toHaveBeenNthCalledWith(1, 'http://127.0.0.1:3102/info', expect.any(Object));
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'http://127.0.0.1:3104/info', expect.any(Object));
    expect(fetchMock).toHaveBeenNthCalledWith(3, 'http://127.0.0.1:3102/info', expect.any(Object));
  });

  it('should normalize request paths', async () => {
    const discoverServiceMock = vi.fn().mockResolvedValue([serviceInstances[0]]);
    const fetchMock = vi.fn().mockResolvedValue(new Response('OK'));

    vi.stubGlobal('fetch', fetchMock);

    const consulClient = {
      discoverService: discoverServiceMock,
    } as unknown as ConsulClient;

    const consumer = new ServiceConsumer(consulClient);

    await consumer.request('service-a', 'health');

    expect(fetchMock).toHaveBeenCalledWith('http://127.0.0.1:3102/health', expect.any(Object));
  });

  it('should forward request options', async () => {
    const discoverServiceMock = vi.fn().mockResolvedValue([serviceInstances[0]]);
    const fetchMock = vi.fn().mockResolvedValue(new Response('Created', { status: 201 }));

    vi.stubGlobal('fetch', fetchMock);

    const consulClient = {
      discoverService: discoverServiceMock,
    } as unknown as ConsulClient;

    const consumer = new ServiceConsumer(consulClient);

    const response = await consumer.request('service-a', '/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'test' }),
    });

    expect(fetchMock).toHaveBeenCalledWith('http://127.0.0.1:3102/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'test' }),
      signal: undefined,
    });
    expect(response.status).toBe(201);
  });

  it('should throw an error when no healthy instances are found', async () => {
    const discoverServiceMock = vi.fn().mockResolvedValue([]);
    const fetchMock = vi.fn();

    vi.stubGlobal('fetch', fetchMock);

    const consulClient = {
      discoverService: discoverServiceMock,
    } as unknown as ConsulClient;

    const consumer = new ServiceConsumer(consulClient);

    await expect(consumer.request('service-a', '/health')).rejects.toThrow(
      'No healthy instances found for service "service-a"',
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should propagate service discovery errors', async () => {
    const discoverServiceMock = vi.fn().mockRejectedValue(new Error('Consul connection failed'));
    const fetchMock = vi.fn();

    vi.stubGlobal('fetch', fetchMock);

    const consulClient = {
      discoverService: discoverServiceMock,
    } as unknown as ConsulClient;

    const consumer = new ServiceConsumer(consulClient);

    await expect(consumer.request('service-a', '/health')).rejects.toThrow(
      'Consul connection failed',
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should propagate HTTP request errors', async () => {
    const discoverServiceMock = vi.fn().mockResolvedValue([serviceInstances[0]]);
    const fetchMock = vi.fn().mockRejectedValue(new Error('Connection refused'));

    vi.stubGlobal('fetch', fetchMock);

    const consulClient = {
      discoverService: discoverServiceMock,
    } as unknown as ConsulClient;

    const consumer = new ServiceConsumer(consulClient);

    await expect(consumer.request('service-a', '/health')).rejects.toThrow('Connection refused');
  });
});
