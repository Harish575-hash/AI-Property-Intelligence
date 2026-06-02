"use client";

import React, { useState } from "react";
import { useAuth } from "../context";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, Loader2, Lock, Mail, ArrowRight } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const router = useRouter();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg("Please fill in all standard credentials.");
      return;
    }
    
    setIsLoading(true);
    setErrorMsg("");
    
    // Simulate API Auth delay
    setTimeout(async () => {
      const success = await login(email);
      if (success) {
        router.push("/");
      } else {
        setErrorMsg("Invalid authorization connection.");
        setIsLoading(false);
      }
    }, 1000);
  };

  return (
    <div className="w-full max-w-md p-6 glass-panel rounded-3xl space-y-8 animate-fade-in">
      {/* Brand logo header */}
      <div className="text-center space-y-3">
        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto glow-btn">
          <Building2 className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight gradient-text">Welcome back</h2>
          <p className="text-zinc-500 text-xs mt-1">AI Property Ingestion & Compliance Portal</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs text-center">
          {errorMsg}
        </div>
      )}

      {/* Login Credentials Form */}
      <form onSubmit={handleLoginSubmit} className="space-y-5">
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3 top-3.5 w-4 h-4 text-zinc-500" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. guest.owner@propvia-portfolio.ai"
              className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-xs focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-3.5 w-4 h-4 text-zinc-500" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-xs focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-semibold text-xs py-3.5 rounded-xl transition-all cursor-pointer glow-btn"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-white" />
              Verifying Clerk Session...
            </>
          ) : (
            <>
              Sign In to Workspace
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </form>

      {/* Recruiter Cheat Sheet */}
      <div className="p-4 bg-zinc-950/60 border border-white/5 rounded-2xl space-y-2 text-[10px] text-zinc-500 leading-normal">
        <span className="font-bold text-indigo-400 uppercase tracking-wider block">🔑 Sandbox Cheat-Sheet</span>
        <p>Type these email handles to instantly simulate different roles:</p>
        <ul className="list-disc pl-4 space-y-1 mt-1 text-zinc-400">
          <li><strong>Owner</strong>: <code>owner@propvia.ai</code> (Full edit permissions)</li>
          <li><strong>Analyst</strong>: <code>analyst@propvia.ai</code> (Edit files, no delete)</li>
          <li><strong>Auditor</strong>: <code>auditor@propvia.ai</code> (Read-only, financial graphs hidden)</li>
        </ul>
      </div>

      <div className="text-center">
        <span className="text-[10px] text-zinc-500">
          Don't have an invite?{" "}
          <Link href="/signup" className="text-indigo-400 hover:underline">
            Request workspace access
          </Link>
        </span>
      </div>
    </div>
  );
}
