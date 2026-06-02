"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export type WorkspaceRole = "Owner" | "Analyst" | "Auditor";

interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: WorkspaceRole;
}

interface AuthContextType {
  user: UserProfile | null;
  role: WorkspaceRole;
  token: string | null;
  isLoading: boolean;
  login: (email: string) => Promise<boolean>;
  signup: (email: string) => Promise<boolean>;
  logout: () => void;
  updateRole: (newRole: WorkspaceRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<WorkspaceRole>("Owner");
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Load session from local storage on client load
    const storedUser = localStorage.getItem("propvia_ai_user");
    const storedToken = localStorage.getItem("propvia_ai_token");
    const storedRole = localStorage.getItem("propvia_ai_role");

    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      setToken(storedToken);
      setRole((storedRole as WorkspaceRole) || "Owner");
    } else {
      // Mock login default so recruiters aren't blocked by auth forms!
      const defaultUser: UserProfile = {
        id: "demo-user-12345",
        email: "guest.owner@propvia-portfolio.ai",
        name: "Guest Owner",
        role: "Owner"
      };
      const defaultToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.simulated_clerk_token_role_owner";
      
      setUser(defaultUser);
      setToken(defaultToken);
      setRole("Owner");
      localStorage.setItem("propvia_ai_user", JSON.stringify(defaultUser));
      localStorage.setItem("propvia_ai_token", defaultToken);
      localStorage.setItem("propvia_ai_role", "Owner");
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string): Promise<boolean> => {
    try {
      const res = await fetch("http://127.0.0.1:8000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "password123" })
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setToken(data.token);
        setRole(data.user.role);
        
        localStorage.setItem("propvia_ai_user", JSON.stringify(data.user));
        localStorage.setItem("propvia_ai_token", data.token);
        localStorage.setItem("propvia_ai_role", data.user.role);
        return true;
      }
    } catch (e) {
      printError("Login failed connecting to backend API:", e);
    }
    return false;
  };

  const signup = async (email: string): Promise<boolean> => {
    try {
      const res = await fetch("http://127.0.0.1:8000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "password123" })
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setToken(data.token);
        setRole(data.user.role);
        
        localStorage.setItem("propvia_ai_user", JSON.stringify(data.user));
        localStorage.setItem("propvia_ai_token", data.token);
        localStorage.setItem("propvia_ai_role", data.user.role);
        return true;
      }
    } catch (e) {
      printError("Signup failed:", e);
    }
    return false;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setRole("Owner");
    localStorage.removeItem("propvia_ai_user");
    localStorage.removeItem("propvia_ai_token");
    localStorage.removeItem("propvia_ai_role");
    router.push("/login");
  };

  const updateRole = (newRole: WorkspaceRole) => {
    setRole(newRole);
    localStorage.setItem("propvia_ai_role", newRole);
    if (user) {
      const updatedUser = { ...user, role: newRole };
      setUser(updatedUser);
      localStorage.setItem("propvia_ai_user", JSON.stringify(updatedUser));
    }
  };

  const printError = (msg: string, err: any) => {
    console.error(msg, err);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        token,
        isLoading,
        login,
        signup,
        logout,
        updateRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
