# AKOSH MARKET

AKOSH MARKET frontend + Bun server deployment scaffold.

## Local run

1. Install Bun.
2. Run `bun install`.
3. Run `bun run dev`.
4. Open `http://localhost:3000`.

## Health check

Open `/health`. It should return JSON with `ok: true`.

## Deployment

The repository includes a Dockerfile for a Render Web Service using Docker.
Set the health check path to `/health`.

## Important current status

This is the deployment foundation only. The existing frontend calls many `/api/*`
routes, and those business APIs are not implemented yet. They must be added to
match the frontend's existing request/response contract before the marketplace
can work end-to-end. Do not enter real customer data until that work is complete.

The production database should be a persistent PostgreSQL service. Do not rely on
the container's local filesystem for customer, product, cart, or order data.
