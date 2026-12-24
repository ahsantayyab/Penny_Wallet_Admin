"use client";

import { useState } from "react";
import { useAction } from "@/components/actions";
import { holdWallet, releaseHold } from "@/components/holds";
import { Button, Notice, Page, Pill, Table, Tabs, Two } from "@/components/ui";
import { pw, useApi, when } from "@/lib/api";

interface Hold { id: string; kind: string; name: string; placedBy: string; scope: string; amount: number; reason?: string; status: string; actorName?: string; releasedByName?: string; createdAt: string }
interface Risk {
  checked: number;
  mismatches: { kind: "user" | "store" | "family"; id: string; name: string; balance: number; expected: number; frozen: boolean }[];
  busy: { id: string; name: string; claims: number; amount: number }[];
}

export default function Holds() {
  const [filter, setFilter] = useState("active");
  const holds = useApi<{ holds: Hold[] }>(`/api/admin/holds?status=${filter}`);
  const risk = useApi<Risk>("/api/admin/risk");
  const act = useAction();
  const reload = () => Promise.all([holds.reload(), risk.reload()]);
  const r = risk.data;
  return (
    <Page title="Safety & holds" note="Every balance is compared with the records that should add up to it. A difference means coins appeared or vanished without a record." error={holds.error ?? risk.error} loading={!r}>
      {r && (
        <>
          <h2 className="font-semibold">Balances that don&apos;t match</h2>
          {r.mismatches.length === 0 ? (
            <Notice tone="good">All {r.checked.toLocaleString("en-US")} balances match their records.</Notice>
          ) : (
            <Table
              head={["Account", "Has", "Should have", "Difference", ""]}
              empty=""
              rows={r.mismatches.map((m) => ({
                key: m.kind + m.id,
                cells: [
                  <Two key="n" top={m.name} bottom={m.kind === "user" ? "Customer" : m.kind === "store" ? "Store" : "Family"} />,
                  pw(m.balance),
                  pw(m.expected),
                  <b key="d" className="text-danger">{m.balance > m.expected ? "+" : "−"}{pw(Math.abs(m.balance - m.expected))}</b>,
                  m.frozen ? <Pill key="f">on hold</Pill> : <Button key="h" kind="danger" onClick={() => act(holdWallet(m.kind, m.id, m.name, reload))}>Hold</Button>,
                ],
              }))}
            />
          )}
          {r.busy.length > 0 && (
            <>
              <h2 className="font-semibold">Unusually busy in the last 24 hours</h2>
              <Table head={["Customer", "Receipts claimed", "Coins", ""]} empty="" rows={r.busy.map((b) => ({ key: b.id, cells: [b.name, b.claims, pw(b.amount), <Button key="h" onClick={() => act(holdWallet("user", b.id, b.name, reload))}>Hold</Button>] }))} />
            </>
          )}
        </>
      )}
      <h2 className="font-semibold">Holds</h2>
      <Tabs value={filter} options={["active", "all"]} onChange={setFilter} />
      {holds.data && (
        <Table
          head={["Account", "What", "Placed by", "Reason", "Status", "When", ""]}
          empty="Nothing is on hold."
          rows={holds.data.holds.map((h) => ({
            key: h.id,
            cells: [
              <Two key="n" top={h.name} bottom={h.kind} />,
              h.scope === "wallet" ? "Everything" : pw(h.amount),
              h.placedBy === "admin" ? h.actorName : "Customer",
              h.reason ?? "",
              <Two key="s" top={<Pill>{h.status}</Pill>} bottom={h.releasedByName && `by ${h.releasedByName}`} />,
              when(h.createdAt),
              h.placedBy === "admin" && h.status === "active" && <Button key="r" onClick={() => act(releaseHold(h.id, `the hold on ${h.name}`, reload))}>Release</Button>,
            ],
          }))}
        />
      )}
    </Page>
  );
}
