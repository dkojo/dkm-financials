// Shared JSON schemas: they validate input, shape output (undeclared fields are dropped)
// and feed the OpenAPI docs.
export const errorSchema = {
  type: "object",
  properties: { error: { type: "string" } },
  required: ["error"],
} as const;

export const authErrors = {
  401: { description: "Missing, invalid or expired session", ...errorSchema },
  403: { description: "Signed in, but with the wrong role", ...errorSchema },
} as const;

export const bearer = [{ bearerAuth: [] }];

const nullable = <T extends object>(s: T) => ({ ...s, nullable: true });
const str = { type: "string" } as const;
const int = { type: "integer" } as const;
const num = { type: "number" } as const;

export const clientOverviewSchema = {
  type: "object",
  properties: {
    firstName: str,
    lastName: str,
    activePolicies: int,
    nextPayment: nullable({
      type: "object",
      properties: { amount: num, due: { type: "string", format: "date" } },
    }),
    newDocuments: {
      type: "object",
      properties: { count: int, latestTitle: nullable(str) },
    },
    policies: {
      type: "array",
      items: {
        type: "object",
        properties: {
          product: str,
          number: str,
          coverage: num,
          nextDue: nullable({ type: "string", format: "date" }),
          status: { type: "string", enum: ["pending", "active", "lapsed", "cancelled"] },
        },
      },
    },
    latestDocument: nullable({
      type: "object",
      properties: { title: str, product: nullable(str), policyNumber: nullable(str), postedOn: { type: "string", format: "date" } },
    }),
  },
} as const;

const requestStatus = { type: "string", enum: ["needs_review", "in_progress", "waiting_on_client", "resolved"] } as const;

export const adminOverviewSchema = {
  type: "object",
  properties: {
    openRequests: int,
    needsReview: int,
    activePolicies: int,
    clients: int,
    newClientsThisMonth: int,
    openByStatus: {
      type: "array",
      items: { type: "object", properties: { status: requestStatus, count: int } },
    },
    queue: {
      type: "array",
      items: {
        type: "object",
        properties: { ref: str, client: str, type: str, status: requestStatus, received: { type: "string", format: "date" } },
      },
    },
    latestActivity: nullable({
      type: "object",
      properties: { summary: str, detail: nullable(str), at: { type: "string", format: "date-time" } },
    }),
  },
} as const;
