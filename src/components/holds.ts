import { send } from "@/lib/api";
import { Action } from "./actions";

type Target = "user" | "store" | "family";

export const holdWallet = (target: Target, id: string, name: string, done: () => unknown): Action => ({
  title: `Hold ${name}'s whole wallet?`,
  note: "Nothing can be spent, withdrawn or added until an admin releases it. They can't release it themselves.",
  fields: [{ name: "reason", label: "Reason (kept in the audit log)", minLength: 3 }],
  button: "Hold wallet",
  danger: true,
  run: async (v, key) => {
    await send("/api/admin/holds", "POST", { target, id, reason: v.reason }, key);
    await done();
  },
});

export const holdCoins = (id: string, name: string, available: number, done: () => unknown): Action => ({
  title: `Hold some of ${name}'s coins`,
  note: `${available.toLocaleString("en-US")} PW is available. Held coins can't be used until an admin releases them.`,
  fields: [
    { name: "amount", label: "Amount in PW Coins", type: "number", min: 1 },
    { name: "reason", label: "Reason (kept in the audit log)", minLength: 3 },
  ],
  button: "Hold coins",
  danger: true,
  run: async (v, key) => {
    await send("/api/admin/holds", "POST", { target: "user", id, amount: Number(v.amount), reason: v.reason }, key);
    await done();
  },
});

export const releaseHold = (holdId: string, what: string, done: () => unknown): Action => ({
  title: `Release ${what}?`,
  note: "The coins can be used again straight away.",
  button: "Release",
  run: async () => {
    await send(`/api/admin/holds/${holdId}/release`, "POST");
    await done();
  },
});
