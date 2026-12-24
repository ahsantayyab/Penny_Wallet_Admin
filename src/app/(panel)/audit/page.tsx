"use client";

import { Page, Table } from "@/components/ui";
import { useApi, when } from "@/lib/api";

export default function Audit() {
  const { data, error } = useApi<{ logs: { id: string; actorName: string; action: string; ip?: string; createdAt: string }[] }>("/api/admin/audit-logs");
  return (
    <Page title="Audit log" note="What each admin did. The latest 300 entries." error={error} loading={!data}>
      {data && <Table head={["Admin", "Action", "IP address", "When"]} empty="Nothing yet." rows={data.logs.map((l) => ({ key: l.id, cells: [l.actorName, l.action, l.ip ?? "", when(l.createdAt)] }))} />}
    </Page>
  );
}
