import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildGatewayApp } from '../src/gateway/app.js';
import type { ServiceConsumer } from '../src/consumer/service-consumer.js';

describe('Gateway', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should route requests to the requested service', async () => {
    const request = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ service: 'service-a' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const app = buildGatewayApp({
      request,
    } as unknown as ServiceConsumer);

    const response = await app.inject({
      method: 'GET',
      url: '/api/service-a/info',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ service: 'service-a' });
    expect(request).toHaveBeenCalledWith(
      'service-a',
      '/info',
      expect.objectContaining({ method: 'GET' }),
    );

    await app.close();
  });

  it('should forward query parameters', async () => {
    const request = vi.fn().mockResolvedValue(new Response('ok'));
    const app = buildGatewayApp({
      request,
    } as unknown as ServiceConsumer);

    const response = await app.inject({
      method: 'GET',
      url: '/api/service-b/info?verbose=true',
    });

    expect(response.statusCode).toBe(200);
    expect(request).toHaveBeenCalledWith('service-b', '/info?verbose=true', expect.any(Object));

    await app.close();
  });

  it('should forward HTTP methods, headers, and request bodies', async () => {
    const request = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ created: true }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const app = buildGatewayApp({
      request,
    } as unknown as ServiceConsumer);

    const response = await app.inject({
      method: 'POST',
      url: '/api/service-c/items',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer test-token',
      },
      payload: { name: 'example' },
    });

    expect(response.statusCode).toBe(201);

    const options = request.mock.calls[0]?.[2];

    expect(request).toHaveBeenCalledWith(
      'service-c',
      '/items',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(options.headers.get('authorization')).toBe('Bearer test-token');
    expect(options.body).toBe(JSON.stringify({ name: 'example' }));

    await app.close();
  });

  it('should preserve upstream status and response headers', async () => {
    const request = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const app = buildGatewayApp({
      request,
    } as unknown as ServiceConsumer);

    const response = await app.inject({
      method: 'GET',
      url: '/api/service-a/missing',
    });

    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.json()).toEqual({ error: 'Not found' });

    await app.close();
  });

  it('should return 502 when the requested service is unavailable', async () => {
    const request = vi.fn().mockRejectedValue(new Error('No healthy instances'));
    const app = buildGatewayApp({
      request,
    } as unknown as ServiceConsumer);

    const response = await app.inject({
      method: 'GET',
      url: '/api/service-a/info',
    });

    expect(response.statusCode).toBe(502);
    expect(response.json()).toEqual({
      error: 'Bad Gateway',
      message: 'The requested service is currently unavailable',
    });

    await app.close();
  });
});
