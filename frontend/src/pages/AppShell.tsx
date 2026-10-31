import { Outlet } from "react-router-dom";

export default function AppShell() {
  return (
    <main className="min-h-screen overflow-hidden bg-midnight text-[#f8efd2]">
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_20%_10%,rgba(217,183,95,0.16),transparent_30%),radial-gradient(circle_at_85%_15%,rgba(82,32,139,0.32),transparent_32%),linear-gradient(135deg,#090713,#160d25_48%,#05040b)]" />
      <div className="fixed inset-0 -z-10 opacity-[0.13] [background-image:linear-gradient(rgba(244,223,158,.22)_1px,transparent_1px),linear-gradient(90deg,rgba(244,223,158,.18)_1px,transparent_1px)] [background-size:42px_42px]" />
      <Outlet />
    </main>
  );
}

