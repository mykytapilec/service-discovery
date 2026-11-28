import { ConsulClient } from '../discovery/consul-client.js';

export interface ServiceRequestOptions {
  method?: string;
  headers?: HeadersInit;
  body?: BodyInit | null;
  signal?: AbortSignal;
}

export class ServiceConsumer {
  private readonly consulClient: ConsulClient;
  private readonly roundRobinIndexes = new Map<string, number>();

  constructor(consulClient: ConsulClient) {
    this.consulClient = consulClient;
  }

  async request(
    serviceName: string,
    path: string,
    options: ServiceRequestOptions = {},
  ): Promise<Response> {
    const instances = await this.consulClient.discoverService(serviceName);

    if (instances.length === 0) {
      throw new Error(`No healthy instances found for service "${serviceName}"`);
    }

    const index = this.roundRobinIndexes.get(serviceName) ?? 0;
    const instance = instances[index % instances.length];

    this.roundRobinIndexes.set(serviceName, (index + 1) % instances.length);

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = `http://${instance.address}:${instance.port}${normalizedPath}`;

    return fetch(url, {
      method: options.method ?? 'GET',
      headers: options.headers,
      body: options.body,
      signal: options.signal,
    });
  }
}
