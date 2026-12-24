"use client";

import { useRouter } from "next/navigation";
import { use } from "react";
import { useAction } from "@/components/actions";
import { holdCoins, holdWallet, releaseHold } from "@/components/holds";
import { Button, Page, Pill, Stat, Table, Two } from "@/components/ui";
import { pw, send, useApi, when } from "@/lib/api";

interface Detail {
  user: { id: string; name: string; email: string; phone?: string; role: string; status: string; emailVerified: boolean; walletBalance: number; heldByUser: number; heldByAdmin: number; frozen: boolean; createdAt: string };
  transactions: { id: string; type: string; amount: number; detail: string; status: string; createdAt: string }[];
  holds: { id: string; placedBy: string; scope: string; amount: number; reason?: string; status: string; createdAt: string }[];
}

export default function Customer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, reload } = useApi<Detail>(`/api/admin/users/${id}`);
  const act = useAction();
  const router = useRouter();
  const u = data?.user;
  return (
    <Page
      title={u?.name ?? "Customer"}
      printDetail={u?.email}
      note={u && `${u.email}${u.phone ? ` · ${u.phone}` : ""} · ${u.emailVerified ? "email verified" : "email not verified"} · joined ${when(u.createdAt)}`}
      error={error}
      loading={!u}
      actions={
        u && (
          <>
            {!u.frozen && <Button onClick={() => act(holdCoins(id, u.name, u.walletBalance, reload))}>Hold coins</Button>}
            {!u.frozen && <Button onClick={() => act(holdWallet("user", id, u.name, reload))}>Hold whole wallet</Button>}
            <Button
              onClick={() =>
                act({
                  title: u.status === "suspended" ? `Let ${u.name} back in?` : `Suspend ${u.name}?`,
                  note: u.status === "suspended" ? "They can log in and use their wallet again." : "They won't be able to log in or use their wallet. Their coins stay where they are.",
                  button: u.status === "suspended" ? "Reactivate" : "Suspend",
                  danger: u.status !== "suspended",
                  run: async () => {
                    await send(`/api/admin/users/${id}`, "PATCH", { status: u.status === "suspended" ? "active" : "suspended" });
                    await reload();
                  },
                })
              }
            >
              {u.status === "suspended" ? "Reactivate" : "Suspend"}
            </Button>
            <Button
              onClick={() =>
                act({
                  title: `Delete ${u.name}'s account?`,
                  note: "This can't be undone. It only works when the account has no coins, no open withdrawal and no family.",
                  button: "Delete account",
                  danger: true,
                  run: async () => {
                    await send(`/api/admin/users/${id}`, "DELETE");
                    router.push("/customers");
                  },
                })
              }
            >
              Delete
            </Button>
          </>
        )
      }
    >
      {u && data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Available" value={pw(u.walletBalance)} />
            <Stat label="Held by the customer" value={pw(u.heldByUser)} />
            <Stat label="Held by admin" value={pw(u.heldByAdmin)} />
            <div className="rounded-2xl border bg-surface p-5 shadow-card"><p className="mb-2 text-sm text-muted">Status</p><Pill>{u.frozen ? "on hold" : u.status}</Pill></div>
          </div>
          <h2 className="font-semibold">Holds</h2>
          <Table
            head={["What", "Placed by", "Reason", "Status", "When", ""]}
            empty="No holds."
            rows={data.holds.map((h) => ({
              key: h.id,
              cells: [
                h.scope === "wallet" ? "Whole wallet" : pw(h.amount),
                h.placedBy === "admin" ? "Admin" : "Customer",
                h.reason ?? "",
                <Pill key="s">{h.status}</Pill>,
                when(h.createdAt),
                h.placedBy === "admin" && h.status === "active" && <Button key="r" onClick={() => act(releaseHold(h.id, h.scope === "wallet" ? "the whole wallet" : pw(h.amount), reload))}>Release</Button>,
              ],
            }))}
          />
          <h2 className="font-semibold">Latest transactions</h2>
          <Table head={["Type", "Amount", "Status", "When"]} empty="No transactions yet." rows={data.transactions.map((t) => ({ key: t.id, cells: [<Two key="t" top={t.type.replaceAll("_", " ")} bottom={t.detail} />, pw(t.amount), <Pill key="s">{t.status}</Pill>, when(t.createdAt)] }))} />
        </>
      )}
    </Page>
  );
}
