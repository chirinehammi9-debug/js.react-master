import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="app-main">
        <Topbar onOpenMenu={() => setSidebarOpen(true)} />
        <main className="content">
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>EV Tunisia · Réseau de recharge intelligent</span>
          <span>Démo locale — {new Date().getFullYear()}</span>
        </footer>
      </div>
    </div>
  );
}
