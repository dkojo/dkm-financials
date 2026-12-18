import { cache } from "react";
import { apiGet } from "./api";

export type Overview = {
  firstName: string;
  lastName: string;
  activePolicies: number;
  nextPayment: { amount: number; due: string } | null;
  newDocuments: { count: number; latestTitle: string | null };
  policies: { product: string; number: string; coverage: number; nextDue: string | null; status: string }[];
  latestDocument: { title: string; product: string | null; policyNumber: string | null; postedOn: string } | null;
};

// cache(): the header and the page body share one API call per request.
export const getOverview = cache(() => apiGet<Overview>("/me/overview"));
