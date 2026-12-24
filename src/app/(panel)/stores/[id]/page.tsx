"use client";

import { useRouter } from "next/navigation";
import { use } from "react";
import { useAction } from "@/components/actions";
import { holdWallet, releaseHold } from "@/components/holds";
import { Button, Notice, Page, Pill, Stat, Table } from "@/components/ui";
import { pw, send, useApi, when } from "@/lib/api";
import type { StoreRow } from "../store";

interface Entry { id: string; type: string; amount: number; balanceAfter: number; note: string; createdAt: string }

export default function StoreDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const stores = useApi<{ stores: StoreRow[] }>("/api/admin/stores");
  const ledger = useApi<{ entries: Entry[] }>(`/api/admin/stores/${id}/ledger`);
  const act = useAction();
  const router = useRouter();
  const s = stores.data?.stores.find((x) => x.id === id);
  const reload = () => Promise.all([stores.reload(), ledger.reload()]);

  function setStatus(status: string, verb: string, note: string, danger = false) {
    act({
      title: `${verb} ${s!.name}?`,
      note,
      fields: danger ? [{ name: "reason", label: "Reason (the store will see it)" }] : undefined,
      button: verb,
      danger,
      run: async (v) => {
        await send(`/api/admin/stores/${id}`, "PATCH", { status, ...(v.reason ? { reason: v.reason } : {}) });
        await reload();
      },
    });
  }

  async function release() {
    const { holds } = await send<{ holds: { id: string; kind: string; targetId: string }[] }>("/api/admin/holds");
    const hold = holds.find((h) => h.kind === "store" && h.targetId === id);
    if (hold) act(releaseHold(hold.id, `${s!.name}'s balance`, reload));
  }

  return (
    <Page
      title={s?.name ?? "Store"}
      printDetail={s?.email}
      note={s && [s.email, s.contactPhone, s.address].filter(Boolean).join(" · ")}
      error={stores.error ?? (stores.data && !s ? "Store not found" : undefined)}
      loading={!s}
      actions={
        s && (
          <>
            {s.status !== "approved" && <Button kind="main" onClick={() => setStatus("approved", s.status === "suspended" ? "Reactivate" : "Approve", "The store can give digital change once it has a balance.")}>{s.status === "suspended" ? "Reactivate" : "Approve"}</Button>}
            {s.status === "pending" && <Button onClick={() => setStatus("rejected", "Reject", "The store can't give digital change.", true)}>Reject</Button>}
            {s.status === "approved" && (
              <>
                <Button
                  kind="main"
                  onClick={() =>
                    act({
                      title: `Add balance to ${s.name}`,
                      note: "The store hands these coins out as digital change. Only add what you've been paid for.",
                      fields: [
                        { name: "amount", label: "Amount in PW Coins (100 PW = $1)", type: "number", min: 1 },
                        { name: "note", label: "Note, such as a payment reference", optional: true },
                      ],
                      button: "Add balance",
                      run: async (v, key) => {
                        await send(`/api/admin/stores/${id}/credit`, "POST", { amount: Number(v.amount), ...(v.note ? { note: v.note } : {}) }, key);
                        await reload();
                      },
                    })
                  }
                >
                  Add balance
                </Button>
                <Button onClick={() => setStatus("suspended", "Suspend", "The store can't give digital change until you reactivate it.", true)}>Suspend</Button>
              </>
            )}
            {s.walletBalance === 0 && (
              <Button
                onClick={() =>
                  act({
                    title: `Delete ${s.name}?`,
                    note: "The store can no longer log in. This can't be undone.",
                    button: "Delete store",
                    danger: true,
                    run: async () => {
                      await send(`/api/admin/stores/${id}`, "DELETE");
                      router.push("/stores");
                    },
                  })
                }
              >
                Delete
              </Button>
            )}
            {s.frozen ? <Button onClick={release}>Release hold</Button> : <Button onClick={() => act(holdWallet("store", id, s.name, reload))}>Hold balance</Button>}
          </>
        )
      }
    >
      {s && (
        <>
          {s.statusReason && <Notice tone="warn">Reason given: {s.statusReason}</Notice>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Balance" value={pw(s.walletBalance)} />
            <Stat label="Change given" value={pw(s.totalChangeIssued)} />
            <Stat label="Receipts claimed" value={s.totalTransactions.toLocaleString("en-US")} />
            <div className="rounded-2xl border bg-surface p-5"><p className="mb-2 text-sm text-muted">Status</p><Pill>{s.frozen ? "on hold" : s.status}</Pill></div>
          </div>
          <h2 className="font-semibold">Balance history</h2>
          <Table head={["Change", "Balance after", "Note", "When"]} empty="Nothing yet." rows={(ledger.data?.entries ?? []).map((e) => ({ key: e.id, cells: [`${e.type === "credit" ? "+" : "−"}${pw(e.amount)}`, pw(e.balanceAfter), e.note, when(e.createdAt)] }))} />
        </>
      )}
    </Page>
  );
}
