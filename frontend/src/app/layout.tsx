"use client";

import React from "react";
import { AuthProvider, useAuth } from "./context";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, UploadCloud, GitCompare, 
  ShieldCheck, LogOut, KeyRound, Building2
} from "lucide-react";
import "./globals.css";

function AppLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, role, logout, updateRole } = useAuth();
  const pathname = usePathname();

  const isAuthPage = pathname === "/login" || pathname === "/signup";

  if (isAuthPage) {
    return <main className="min-h-screen flex items-center justify-center p-4">{children}</main>;
  }

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/upload", label: "Upload Center", icon: UploadCloud },
    { href: "/compare", label: "Compare Matrix", icon: GitCompare }
  ];

  return (
    <div className="flex min-h-screen">
      {/* Sidebar Navigation */}
      <aside className="w-64 glass-panel border-r border-white/5 flex flex-col justify-between p-6 fixed h-screen z-10">
        <div>
          {/* Logo Branding */}
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="p-2 bg-indigo-600 rounded-xl glow-btn">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight gradient-text block">Propvia + AI</span>
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">Intelligence</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group text-sm font-medium ${
                    isActive
                      ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                      : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
                  }`}
                >
                  <Icon className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 ${isActive ? "text-indigo-400" : "text-zinc-400"}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Workspace Controller & Profile Footer */}
        <div className="space-y-6">
          {/* Interactive Role Switcher Widget (RBAC Simulator) */}
          <div className="p-4 bg-zinc-900/60 border border-white/5 rounded-2xl">
            <div className="flex items-center gap-2 mb-2 px-1">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider">Workspace Role</span>
            </div>
            <select
              value={role}
              onChange={(e) => updateRole(e.target.value as any)}
              className="w-full bg-zinc-950 border border-white/10 rounded-lg py-2 px-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="Owner">👑 Owner (Full Access)</option>
              <option value="Analyst">📊 Analyst (Editor)</option>
              <option value="Auditor">🔍 Auditor (Read Only)</option>
            </select>
            <span className="text-[9px] text-zinc-500 mt-1.5 block px-1 leading-normal">
              Simulates different UI/API accesses dynamically.
            </span>
          </div>

          {/* User Profile Summary */}
          {user && (
            <div className="flex items-center justify-between border-t border-white/5 pt-4 px-1">
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-white truncate">{user.name}</p>
                <p className="text-[10px] text-zinc-500 truncate">{user.email}</p>
              </div>
              <button 
                onClick={logout}
                title="Sign Out"
                className="p-2 hover:bg-red-500/10 hover:text-red-400 text-zinc-500 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Panel Area */}
      <div className="flex-1 pl-64 min-h-screen flex flex-col">
        {/* Top Header */}
        <header className="h-16 border-b border-white/5 px-8 flex items-center justify-between glass-panel sticky top-0 z-2">
          <div>
            <h1 className="text-sm font-semibold text-zinc-300">
              Active Workspace: <span className="text-indigo-400">Oregon Portfolio A</span>
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
              Live Demo Fallback Active
            </span>
            <Link 
              href="/login"
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Auth Portal
            </Link>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <title>Propvia + AI | Property Intelligence Platform</title>
        <meta name="description" content="AI-driven full-stack property parsing, conversational RAG contracts explorer, and budget analytics dashboard." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <AuthProvider>
          <AppLayoutContent>{children}</AppLayoutContent>
        </AuthProvider>
      </body>
    </html>
  );
}
