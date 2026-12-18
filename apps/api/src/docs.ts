// OpenAPI spec + Swagger UI at /docs. Development only: in production /docs is a 404,
// because a public map of the API only helps attackers.
import type { FastifyInstance } from "fastify";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";

export const docsEnabled = process.env.NODE_ENV !== "production";

// Must run before routes are registered, so the spec picks them up.
export async function registerSpec(app: FastifyInstance) {
  if (!docsEnabled) return;
  await app.register(swagger, {
    openapi: {
      openapi: "3.0.3",
      info: {
        title: "DKM Financials API",
        version: "0.1.0",
        description:
          "Backend for the DKM Financials client portal and admin workspace.\n\n" +
          "**To try a protected route:** call `POST /auth/login`, copy the `token` from the response, " +
          "click **Authorize** and paste it in. Use `portal: \"client\"` for `/me/*` and `portal: \"admin\"` for `/admin/*`.",
      },
      servers: [{ url: `http://localhost:${process.env.PORT ?? 4000}`, description: "Local" }],
      tags: [
        { name: "health", description: "Liveness and readiness probes" },
        { name: "auth", description: "Sign in and sign out" },
        { name: "client", description: "Client portal data (client session required)" },
        { name: "admin", description: "Admin workspace data (admin session required)" },
      ],
      components: {
        securitySchemes: {
          bearerAuth: { type: "http", scheme: "bearer", description: "Session token from POST /auth/login" },
        },
      },
    },
  });
}

export async function registerUi(app: FastifyInstance) {
  if (!docsEnabled) return;
  await app.register(swaggerUi, {
    routePrefix: "/docs",
    uiConfig: { persistAuthorization: true, docExpansion: "list", tryItOutEnabled: true },
  });
}
