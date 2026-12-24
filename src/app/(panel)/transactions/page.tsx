"use client";

import { useState } from "react";
import { CSV_LINK, Page, Pill, Table, Tabs, Two } from "@/components/ui";
import { pw, useApi, when } from "@/lib/api";

interface Tx { id: string; userName: string; userEmail: string; type: string; amount: number; storeName?: string; causeName?: string; status: string; createdAt: string }

export default function Transactions() {
  const [type, setType] = useState("all");
  const { data, error } = useApi<{ transactions: Tx[] }>(`/api/admin/transactions?type=${type}`);
  return (
    <Page title="Transactions" printDetail={`${type.replaceAll("_", " ")}, latest 500`} note="The latest 500. Download the CSV for everything." error={error} actions={<a href={`/api/admin/transactions/export?type=${type}`} className={CSV_LINK}>Download CSV</a>}>
      <Tabs value={type} options={["all", "credit", "donation", "withdrawal", "reward", "family_contribution", "family_withdrawal"]} onChange={setType} />
      {data && <Table head={["Customer", "Type", "Amount", "Status", "When"]} empty="No transactions here." rows={data.transactions.map((t) => ({ key: t.id, cells: [<Two key="u" top={t.userName} bottom={t.userEmail} />, <Two key="t" top={t.type.replaceAll("_", " ")} bottom={t.storeName ?? t.causeName} />, pw(t.amount), <Pill key="s">{t.status}</Pill>, when(t.createdAt)] }))} />}
    </Page>
  );
}
