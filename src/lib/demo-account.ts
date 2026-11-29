/*
  The public demo account — for recruiters and anyone else who wants to look
  around without signing up.

  These credentials are PUBLIC on purpose: the login page prints them. Nothing
  here is a secret, and nothing about this account is privileged — it is an
  ordinary member (never an admin), scoped by the same RLS as every other user.

  The address uses the reserved `.test` TLD (RFC 2606), so no inbox can ever
  exist for it: a "Forgot password?" for this address goes nowhere, and nobody
  can take the account over through an emailed link.

  `scripts/demo-account.mjs` creates the account and (re)seeds it with sample
  data; it imports this file, so the page and the script can never disagree.
  Node 24 strips the types natively, which is why this file must stay plain
  `export const` / `export function` — no enums, no namespaces.
*/

export const DEMO_ACCOUNT = {
  email: "demo@rabbitverse.test",
  password: "Demo#Rabbit2026",
  name: "Guest",
} as const;

/** True for the shared demo login — used to refuse credential changes. */
export function isDemoAccount(email: string | null | undefined): boolean {
  return (email ?? "").trim().toLowerCase() === DEMO_ACCOUNT.email;
}
