import { cache } from "react";
import { apiGet } from "./api";

export type AdminOverview = {
  openRequests: number;
  needsReview: number;
  activePolicies: number;
  clients: number;
  newClientsThisMonth: number;
  openByStatus: { status: string; count: number }[];
  queue: { ref: string; client: string; type: string; status: string; received: string }[];
  latestActivity: { summary: string; detail: string | null; at: string } | null;
};

export const getAdminMe = cache(() => apiGet<{ firstName: string; lastName: string }>("/admin/me"));
export const getAdminOverview = cache(() => apiGet<AdminOverview>("/admin/overview"));

export const statusLabel: Record<string, string> = {
  needs_review: "Needs review",
  in_progress: "In progress",
  waiting_on_client: "Waiting on client",
  resolved: "Resolved",
};
