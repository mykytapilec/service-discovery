# Service Discovery

A service discovery system built with Node.js, TypeScript, Fastify, and Consul. The project demonstrates service registration, health monitoring, dynamic service discovery, load balancing, and request routing through an API Gateway.

## Overview

The system consists of three independent services, a Consul service registry, a service discovery client, a service consumer, and an API Gateway.

Each service registers itself with Consul and exposes HTTP endpoints. The service discovery client retrieves healthy service instances from Consul, while the service consumer selects an instance using round-robin load balancing. The API Gateway provides a single entry point for accessing the services.

## Architecture

```mermaid
flowchart TD
    Client[HTTP Client]
    Gateway[API Gateway<br/>Port 3110]
    Consumer[Service Consumer<br/>Round Robin]
    Discovery[Consul Discovery Client]
    Consul[Consul<br/>Port 8500]

    ServiceA[Service A<br/>Port 3102]
    ServiceB[Service B<br/>Port 3103]
    ServiceC[Service C<br/>Port 3104]

    Client --> Gateway
    Gateway --> Consumer
    Consumer --> Discovery
    Discovery -->|Discover healthy instances| Consul

    Consumer -->|HTTP request| ServiceA
    Consumer -->|HTTP request| ServiceB
    Consumer -->|HTTP request| ServiceC

    ServiceA -->|Register and health checks| Consul
    ServiceB -->|Register and health checks| Consul
    ServiceC -->|Register and health checks| Consul
```

### Components

| Component   | Description                             | Default Port |
| ----------- | --------------------------------------- | -----------: |
| Consul      | Service registry and health monitoring  |         8500 |
| Service A   | Independent HTTP service                |         3102 |
| Service B   | Independent HTTP service                |         3103 |
| Service C   | Independent HTTP service                |         3104 |
| API Gateway | Single entry point for service requests |         3110 |

The API Gateway port defaults to `3110` to avoid conflicts with applications commonly using port `3100`.

### Service Discovery Flow

1. Each service starts its HTTP server.
2. The service registers its ID, name, address, port, and health check with Consul.
3. Consul periodically checks the service health endpoint.
4. The Consul Discovery Client requests healthy instances using the Consul Health API.
5. The Service Consumer selects an instance using round-robin selection.
6. The API Gateway forwards the incoming request to the selected service.
7. The upstream response is returned to the original client.

The discovery client queries Consul for passing instances on every service request. The round-robin index is maintained separately for each service name.

## Roadmap Project

This project was built as part of the roadmap.sh Service Discovery challenge.

Project requirements and learning objectives:

[Service Discovery — roadmap.sh](https://roadmap.sh/projects/service-discovery)

## Technology Stack

- Node.js
- TypeScript
- Fastify
- Consul
- Docker
- Docker Compose
- Vitest
- ESLint
- Prettier

## Project Structure

```text
service-discovery/
├── src/
│   ├── consumer/
│   │   └── service-consumer.ts
│   ├── discovery/
│   │   └── consul-client.ts
│   ├── gateway/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── services/
│   │   ├── service-a/
│   │   │   ├── app.ts
│   │   │   ├── consul.ts
│   │   │   └── server.ts
│   │   ├── service-b/
│   │   │   ├── app.ts
│   │   │   ├── consul.ts
│   │   │   └── server.ts
│   │   └── service-c/
│   │       ├── app.ts
│   │       ├── consul.ts
│   │       └── server.ts
│   ├── app.ts
│   └── server.ts
├── tests/
│   ├── app.test.ts
│   ├── consul-client.test.ts
│   ├── gateway.test.ts
│   ├── service-a-consul.test.ts
│   ├── service-a.test.ts
│   ├── service-b-consul.test.ts
│   ├── service-b.test.ts
│   ├── service-c-consul.test.ts
│   ├── service-c.test.ts
│   └── service-consumer.test.ts
├── docker-compose.yml
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── README.md
```

## Prerequisites

Make sure the following tools are installed:

- Node.js 22 or later
- npm
- Docker
- Docker Compose

## Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/mykytapilec/service-discovery.git
cd service-discovery
npm install
```

## Running the Application

Run each component in a separate terminal.

### 1. Start Consul

Start the Consul container:

```bash
docker compose up -d consul
```

Check the container status:

```bash
docker compose ps
```

Follow the Consul logs:

```bash
docker compose logs -f consul
```

The Consul container should report a healthy status.

Consul UI:

http://localhost:8500/ui

Check the Consul HTTP API:

```bash
curl --fail http://127.0.0.1:8500/v1/status/leader
```

### 2. Start Service A

```bash
npm run dev:service-a
```

Service A listens on port `3102` by default.

### 3. Start Service B

In another terminal:

```bash
npm run dev:service-b
```

Service B listens on port `3103` by default.

### 4. Start Service C

In another terminal:

```bash
npm run dev:service-c
```

Service C listens on port `3104` by default.

### 5. Start the API Gateway

In another terminal:

```bash
npm run dev:gateway
```

The API Gateway listens on port `3110` by default.

The system is now ready to receive requests through the Gateway.

## API Reference

### Individual Service Endpoints

Each service exposes the following endpoints:

| Service   | Information Endpoint | Health Endpoint |
| --------- | -------------------- | --------------- |
| Service A | `/info`              | `/health`       |
| Service B | `/info`              | `/health`       |
| Service C | `/info`              | `/health`       |

Example direct requests:

```bash
curl --fail http://127.0.0.1:3102/info
curl --fail http://127.0.0.1:3102/health

curl --fail http://127.0.0.1:3103/info
curl --fail http://127.0.0.1:3103/health

curl --fail http://127.0.0.1:3104/info
curl --fail http://127.0.0.1:3104/health
```

Example information response:

```json
{
  "service": "service-a",
  "timestamp": "2026-01-01T12:00:00.000Z"
}
```

Example health response:

```json
{
  "status": "ok"
}
```

### API Gateway Endpoints

The Gateway exposes service endpoints using the following URL pattern:

```text
/api/:serviceName/*
```

Examples:

| Method | Gateway Endpoint        | Destination         |
| ------ | ----------------------- | ------------------- |
| GET    | `/api/service-a/info`   | Service A `/info`   |
| GET    | `/api/service-a/health` | Service A `/health` |
| GET    | `/api/service-b/info`   | Service B `/info`   |
| GET    | `/api/service-b/health` | Service B `/health` |
| GET    | `/api/service-c/info`   | Service C `/info`   |
| GET    | `/api/service-c/health` | Service C `/health` |

Example requests through the Gateway:

```bash
curl --fail http://127.0.0.1:3110/api/service-a/info
curl --fail http://127.0.0.1:3110/api/service-b/info
curl --fail http://127.0.0.1:3110/api/service-c/info
curl --fail http://127.0.0.1:3110/api/service-c/health
```

The Gateway forwards HTTP methods, query parameters, request headers, and request bodies to the selected service. It returns the upstream response status, headers, and body.

If the requested service has no healthy instances or the upstream request fails, the Gateway returns `502 Bad Gateway`.

### Consul API

List registered services:

```bash
curl --fail http://127.0.0.1:8500/v1/agent/services
```

Check healthy instances of Service A:

```bash
curl --fail "http://127.0.0.1:8500/v1/health/service/service-a?passing=true"
```

Check healthy instances of Service B:

```bash
curl --fail "http://127.0.0.1:8500/v1/health/service/service-b?passing=true"
```

Check healthy instances of Service C:

```bash
curl --fail "http://127.0.0.1:8500/v1/health/service/service-c?passing=true"
```

## Configuration

The services and Gateway support environment variables for their runtime configuration.

| Variable            | Component              | Default                 |
| ------------------- | ---------------------- | ----------------------- |
| `SERVICE_A_PORT`    | Service A              | `3102`                  |
| `SERVICE_A_HOST`    | Service A              | `0.0.0.0`               |
| `SERVICE_A_ADDRESS` | Service A health check | `host.docker.internal`  |
| `SERVICE_B_PORT`    | Service B              | `3103`                  |
| `SERVICE_B_HOST`    | Service B              | `0.0.0.0`               |
| `SERVICE_B_ADDRESS` | Service B health check | `host.docker.internal`  |
| `SERVICE_C_PORT`    | Service C              | `3104`                  |
| `SERVICE_C_ADDRESS` | Service C health check | `host.docker.internal`  |
| `CONSUL_HTTP_ADDR`  | Service A and B        | `http://127.0.0.1:8500` |
| `CONSUL_ADDRESS`    | Service C and Gateway  | `http://127.0.0.1:8500` |
| `GATEWAY_PORT`      | API Gateway            | `3110`                  |
| `GATEWAY_HOST`      | API Gateway            | `0.0.0.0`               |

The services register `127.0.0.1` as their advertised service address. Their health checks use the separately configured health-check address.

The default `host.docker.internal` address allows Consul running inside Docker to reach services running on the host machine. Adjust this address when using a different environment.

## Testing

Run all automated tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Run TypeScript type checking:

```bash
npm run typecheck
```

Run ESLint:

```bash
npm run lint
```

Check code formatting:

```bash
npm run format:check
```

Format source files:

```bash
npm run format
```

Build the application:

```bash
npm run build
```

## Production Build

Compile the TypeScript application:

```bash
npm run build
```

Start the individual compiled services:

```bash
npm run start:service-a
npm run start:service-b
npm run start:service-c
npm run start:gateway
```

Each command should be run in a separate terminal.

## Graceful Shutdown

Services handle `SIGINT` and `SIGTERM` signals.

When a service is stopped, it attempts to deregister itself from Consul and then closes its HTTP server.

The API Gateway also handles shutdown signals and closes its Fastify server.

Use `Ctrl+C` in each terminal to stop the corresponding process.

Stop the Consul container after stopping the application components:

```bash
docker compose down
```

## Troubleshooting

### Consul is not available

Check the container status:

```bash
docker compose ps
```

Inspect the logs:

```bash
docker compose logs consul
```

Verify the HTTP API:

```bash
curl --fail http://127.0.0.1:8500/v1/status/leader
```

### A service cannot register with Consul

Make sure Consul is running and accessible at the configured Consul address.

Check the service logs and verify the corresponding Consul environment variable.

### A service is unhealthy in Consul

Verify that its `/health` endpoint responds successfully.

Check that the configured health-check address is reachable from the Consul container.

### The API Gateway returns 502 Bad Gateway

Check that:

- Consul is running.
- The requested service is registered.
- The service health check is passing.
- The service is listening on its configured port.
- The advertised service address is reachable from the Gateway process.

### A port is already in use

Check which process is listening on the port:

```bash
lsof -nP -iTCP:3110 -sTCP:LISTEN
```

Choose another port using the corresponding environment variable if necessary.

## Development Notes

Consul runs in development mode with in-memory storage. This configuration is intended for local development and testing only.

It is not suitable for production deployments.

For production environments, use a properly configured Consul cluster, persistent storage, appropriate network configuration, and secured service communication.
