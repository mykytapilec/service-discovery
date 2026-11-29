import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/services/service-c/app.js';

describe('Service C', () => {
  it('should return service information', async () => {
    const app = buildApp();

    const response = await app.inject({
      method: 'GET',
      url: '/info',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      service: 'service-c',
    });
    expect(response.json().timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

    await app.close();
  });

  it('should return health status', async () => {
    const app = buildApp();

    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'ok',
    });

    await app.close();
  });
});
