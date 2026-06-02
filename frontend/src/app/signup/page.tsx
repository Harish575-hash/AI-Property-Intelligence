"use client";

import React, { useState } from "react";
import { useAuth } from "../context";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, Loader2, Lock, Mail, ArrowRight, User } from "lucide-react";

export default function Signup() {
  const { signup } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setErrorMsg("Please complete all profile details.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    setTimeout(async () => {
      const success = await signup(email);
      if (success) {
        router.push("/");
      } else {
        setErrorMsg("Failed registering user with local gateway.");
        setIsLoading(false);
      }
    }, 1000);
  };

  return (
    <div className="w-full max-w-md p-6 glass-panel rounded-3xl space-y-8 animate-fade-in">
      <div className="text-center space-y-3">
        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto glow-btn">
          <Building2 className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight gradient-text">Create Account</h2>
          <p className="text-zinc-500 text-xs mt-1">Join Oregon Portfolio A Workspace</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs text-center">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSignupSubmit} className="space-y-5">
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Full Name</label>
          <div className="relative">
            <User className="absolute left-3 top-3.5 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Harish Kumar"
              className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-xs focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3 top-3.5 w-4 h-4 text-zinc-500" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. harish@propvia.ai"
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
              Creating Workspace profile...
            </>
          ) : (
            <>
              Register Member Account
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </form>

      <div className="text-center">
        <span className="text-[10px] text-zinc-500">
          Already have a profile?{" "}
          <Link href="/login" className="text-indigo-400 hover:underline">
            Sign In here
          </Link>
        </span>
      </div>
    </div>
  );
}
