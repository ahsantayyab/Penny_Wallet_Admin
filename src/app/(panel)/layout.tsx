import { ActionProvider } from "@/components/actions";
import { Sidebar } from "@/components/Sidebar";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <ActionProvider>
      <div className="lg:flex print:block">
        <Sidebar />
        <main className="min-w-0 flex-1 p-4 sm:p-8 print:p-0">
          <div className="mx-auto max-w-7xl print:max-w-none">{children}</div>
        </main>
      </div>
    </ActionProvider>
  );
}
