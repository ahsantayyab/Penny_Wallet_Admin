"use client";

import { useAction } from "@/components/actions";
import { holdWallet } from "@/components/holds";
import { Button, Page, Pill, Table, Two } from "@/components/ui";
import { pw, useApi, when } from "@/lib/api";

interface Family { id: string; owner: string; sharedWalletBalance: number; frozen: boolean; pausedByOwner: boolean; members: { id: string; name: string; relation: string }[]; createdAt: string }

export default function Families() {
  const { data, error, reload } = useApi<{ families: Family[] }>("/api/admin/families");
  const act = useAction();
  return (
    <Page title="Families" note="Release a family hold from Safety & holds." error={error} loading={!data}>
      {data && (
        <Table
          head={["Owner", "Shared wallet", "Members", "Status", "Started", ""]}
          empty="No families yet."
          rows={data.families.map((f) => ({
            key: f.id,
            cells: [
              f.owner,
              pw(f.sharedWalletBalance),
              <Two key="m" top={f.members.length} bottom={f.members.map((m) => m.name).join(", ")} />,
              f.frozen ? <Pill key="s">on hold</Pill> : f.pausedByOwner ? <Pill key="s" tone="warn">paused by owner</Pill> : <Pill key="s">active</Pill>,
              when(f.createdAt),
              !f.frozen && <Button key="h" onClick={() => act(holdWallet("family", f.id, `${f.owner}'s family`, reload))}>Hold</Button>,
            ],
          }))}
        />
      )}
    </Page>
  );
}
