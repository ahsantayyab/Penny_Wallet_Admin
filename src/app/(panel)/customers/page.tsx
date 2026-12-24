"use client";

import Link from "next/link";
import { useState } from "react";
import { CSV_LINK, INPUT, Page, Pill, Table, Tabs, Two } from "@/components/ui";
import { pw, useApi, when } from "@/lib/api";

interface Customer { id: string; name: string; email: string; status: string; walletBalance: number; heldByUser: number; heldByAdmin: number; frozen: boolean; createdAt: string }

export default function Customers() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [role, setRole] = useState("customers");
  const { data, error } = useApi<{ users: Customer[] }>(`/api/admin/users?${new URLSearchParams({ role: role === "admins" ? "admin" : "customer", status, search })}`);
  return (
    <Page title="Customers" printDetail={[status !== "all" && status, role === "admins" && "admins", search && `search: ${search}`].filter(Boolean).join(", ")} error={error} actions={<a href="/api/admin/users/export" className={CSV_LINK}>Download CSV</a>}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(String(new FormData(e.currentTarget).get("q")));
        }}
      >
        <input name="q" type="search" aria-label="Search by name or email" placeholder="Search by name or email, then press Enter" className={INPUT} />
      </form>
      <Tabs value={status} options={["all", "active", "suspended"]} onChange={setStatus} />
      <Tabs label="Show" value={role} options={["customers", "admins"]} onChange={setRole} />
      {data && (
        <Table
          head={["Customer", "Available", "On hold", "Status", "Joined"]}
          empty="No customers match."
          rows={data.users.map((u) => ({
            key: u.id,
            cells: [
              <Two key="n" top={<Link href={`/customers/${u.id}`} className="text-primary underline">{u.name}</Link>} bottom={u.email} />,
              pw(u.walletBalance),
              pw(u.heldByUser + u.heldByAdmin),
              <Pill key="s">{u.frozen ? "on hold" : u.status}</Pill>,
              when(u.createdAt),
            ],
          }))}
        />
      )}
    </Page>
  );
}
