// Sample data for the portal UI. Replaced by API data once sign-in is connected.
export const sampleAccount = {
  firstName: "Morgan",
  fullName: "Morgan Taylor",
  nextPayment: { amount: 48.6, due: "January 15, 2027" },
  newDocuments: { count: 1, label: "Annual policy statement" },
  policies: [
    { name: "Term Life · 20 years", number: "TL-20481", coverage: 250000, nextDue: "Jan 15, 2027", status: "Active" },
    { name: "Whole Life", number: "WL-30529", coverage: 100000, nextDue: "Feb 01, 2027", status: "Active" },
  ],
  latestDocument: { title: "2026 annual policy statement", policy: "Term Life · TL-20481", posted: "Dec 12, 2026" },
};

export const usd = (n: number, cents = false) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }).format(n);
