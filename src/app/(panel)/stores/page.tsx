"use client";

import Link from "next/link";
import { useState } from "react";
import { useAction } from "@/components/actions";
import { Button, Page, Pill, Table, Tabs, Two } from "@/components/ui";
import { pw, send, useApi, when } from "@/lib/api";
import type { StoreRow } from "./store";

export default function Stores() {
  const [status, setStatus] = useState("all");
  const { data, error, reload } = useApi<{ stores: StoreRow[] }>("/api/admin/stores");
  const history = useApi<{ allocations: { id: string; storeName: string; amount: number; balanceAfter: number; note: string; createdAt: string }[] }>("/api/admin/allocations");
  const act = useAction();
  const rows = data?.stores.filter((s) => status === "all" || s.status === status) ?? [];
  return (
    <Page
      title="Stores"
      printDetail={status}
      error={error}
      loading={!data}
      actions={
        <Button
          kind="main"
          onClick={() =>
            act({
              title: "Add a store",
              note: "It's approved straight away. You'll get a temporary password to pass on.",
              fields: [
                { name: "name", label: "Store name", minLength: 2 },
                { name: "email", label: "Email", type: "email" },
                { name: "address", label: "Address", optional: true },
                { name: "contactPhone", label: "Phone", optional: true },
              ],
              button: "Add store",
              run: async (v) => {
                const res = await send<{ tempPassword: string; store: { email: string } }>("/api/admin/stores", "POST", v);
                await reload();
                return (
                  <>
                    <p>Login: <b>{res.store.email}</b></p>
                    <p>Temporary password: <b className="select-all">{res.tempPassword}</b></p>
                    <p className="mt-2 text-muted">This password is shown only once. Ask the store to change it after logging in.</p>
                  </>
                );
              },
            })
          }
        >
          Add store
        </Button>
      }
    >
      <Tabs value={status} options={["all", "pending", "approved", "suspended", "rejected"]} onChange={setStatus} />
      <Table
        head={["Store", "Balance", "Change given", "Status", "Applied"]}
        empty="No stores here."
        rows={rows.map((s) => ({
          key: s.id,
          cells: [
            <Two key="n" top={<Link href={`/stores/${s.id}`} className="text-primary underline">{s.name}</Link>} bottom={s.email} />,
            pw(s.walletBalance),
            pw(s.totalChangeIssued),
            <Pill key="s">{s.frozen ? "on hold" : s.status}</Pill>,
            when(s.createdAt),
          ],
        }))}
      />
      <h2 className="font-semibold">Balance given to stores</h2>
      <Table head={["Store", "Added", "Balance after", "Note", "When"]} empty="Nothing added yet." rows={(history.data?.allocations ?? []).map((a) => ({ key: a.id, cells: [a.storeName, pw(a.amount), pw(a.balanceAfter), a.note, when(a.createdAt)] }))} />
    </Page>
  );
}
