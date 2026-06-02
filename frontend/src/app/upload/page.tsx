"use client";

import React, { useState } from "react";
import { useAuth } from "../context";
import { useRouter } from "next/navigation";
import { 
  UploadCloud, FileText, ArrowRight, Loader2, 
  CheckCircle, Coins, AlertTriangle, TrendingUp
} from "lucide-react";

export default function UploadCenter() {
  const { role, token } = useAuth();
  const router = useRouter();
  
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSeeding, setIsSeeding] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      // Auto fill title if empty
      if (!title) {
        const nameWithoutExt = selectedFile.name.split(".")[0].replace(/_/g, " ").replace(/-/g, " ");
        setTitle(nameWithoutExt.replace(/\b\w/g, c => c.toUpperCase()));
      }
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    if (role === "Auditor") {
      alert("⚠️ Access Denied: Auditors do not have permission to upload assets. Switch your role in the sidebar to Owner or Analyst to upload!");
      return;
    }

    if (!file) {
      setErrorMsg("Please select a physical file to upload (.txt or .pdf)");
      return;
    }

    setIsUploading(true);
    setStatusMsg("Reading and uploading document...");

    const formData = new FormData();
    formData.append("file", file);
    if (title) {
      formData.append("title", title);
    }

    try {
      const res = await fetch("http://127.0.0.1:8000/api/properties/upload", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "role-override": role
        },
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        setStatusMsg("Document parsed! Splitting into overlapping semantic chunks... Generating local 384D mathematical embeddings... indexing vector space... Success!");
        setTimeout(() => {
          router.push(`/property/${data.property_id}`);
        }, 1500);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.detail || "Failed uploading property file.");
        setIsUploading(false);
      }
    } catch (err) {
      setErrorMsg("Connection failure connecting to the property parsing pipeline. Check backend!");
      setIsUploading(false);
    }
  };

  const handleLoadSample = async (sampleName: string) => {
    setIsSeeding(sampleName);
    setErrorMsg("");
    setStatusMsg("");

    if (role === "Auditor") {
      alert("⚠️ Access Denied: Auditors do not have permission to load samples. Switch your role in the sidebar to Owner or Analyst!");
      return;
    }

    try {
      const res = await fetch("http://127.0.0.1:8000/api/properties/load-sample", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "role-override": role
        },
        body: JSON.stringify({ sample_name: sampleName })
      });

      if (res.ok) {
        const data = await res.json();
        setStatusMsg("Prepackaged document loaded. Indexing RAG vectors... Done!");
        setTimeout(() => {
          router.push(`/property/${data.property_id}`);
        }, 1200);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.detail || "Access restricted loading sample.");
      }
    } catch (err) {
      setErrorMsg("Failed loading sample. Ensure backend service is running.");
    } finally {
      setIsSeeding(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-fade-in">
      {/* Title */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight gradient-text">Upload Center</h2>
        <p className="text-zinc-400 mt-1">Upload property documents or agreements to parse metadata and index RAG vector databases.</p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-500/15 border border-red-500/30 rounded-xl text-red-400 text-sm">
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-300 text-sm flex items-center gap-3">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-400 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Form Panel */}
        <div className="glass-panel p-6 rounded-2xl lg:col-span-2 space-y-6">
          <h3 className="font-bold text-white text-base">Ingest New Property Document</h3>
          
          <form onSubmit={handleUploadSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Custom Asset Title (Optional)</label>
              <input
                type="text"
                placeholder="e.g. 742 Evergreen Terrace (Rental Lease)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isUploading}
                className="w-full glass-input rounded-xl px-4 py-3 text-sm focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Select File (.pdf, .txt)</label>
              <div className="border border-dashed border-white/10 hover:border-indigo-500/40 rounded-2xl p-8 text-center transition-colors cursor-pointer bg-zinc-950/20 relative group">
                <input
                  type="file"
                  accept=".pdf,.txt"
                  onChange={handleFileChange}
                  disabled={isUploading}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="space-y-3">
                  <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center mx-auto text-zinc-400 group-hover:text-indigo-400 group-hover:bg-indigo-500/10 transition-colors">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  {file ? (
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-white truncate max-w-xs mx-auto">{file.name}</p>
                      <p className="text-[11px] text-zinc-500">{(file.size / 1024).toFixed(1)} KB | Click or drag to replace</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-zinc-300">Choose a file or drag it here</p>
                      <p className="text-[11px] text-zinc-500">PDF and Plain Text documents supported up to 10MB</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isUploading || !file}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-semibold text-sm py-3.5 rounded-xl transition-all cursor-pointer glow-btn"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Parsing and Indexing RAG Embeddings...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Process & Index Document
                </>
              )}
            </button>
          </form>
        </div>

        {/* 1-Click Sandbox Environment Seeder */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between space-y-6">
          <div>
            <h3 className="font-bold text-white text-base">1-Click Sandbox Loader</h3>
            <p className="text-zinc-500 text-xs mt-2 leading-relaxed">
              Don't have a property document ready? Click any card to instantly seed our database with a high-fidelity, real-world scenario.
            </p>
          </div>

          <div className="space-y-3.5">
            {[
              { id: "lease", title: "Residential Lease", type: "Lease Contract", icon: FileText },
              { id: "hoa", title: "Summit Ridge HOA", type: "Community Bylaws", icon: Coins },
              { id: "inspection", title: "Home Inspection", type: "Inspection Report", icon: AlertTriangle },
              { id: "mortgage", title: "Closing Disclosure", type: "Closing Statement", icon: TrendingUp }
            ].map((sample) => {
              const Icon = sample.icon;
              return (
                <button
                  key={sample.id}
                  disabled={isSeeding !== null || isUploading}
                  onClick={() => handleLoadSample(sample.id)}
                  className="w-full glass-card p-3 rounded-xl border border-white/5 text-left hover:scale-[1.01] hover:border-indigo-500/30 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-zinc-850 rounded-lg text-zinc-400 group-hover:text-indigo-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 uppercase tracking-wider block font-semibold">{sample.type}</span>
                      <span className="text-xs font-bold text-white block mt-0.5">{sample.title}</span>
                    </div>
                  </div>
                  <span>
                    {isSeeding === sample.id ? (
                      <Loader2 className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 text-zinc-500" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-3 bg-zinc-950/40 border border-white/5 rounded-xl">
            <span className="text-[10px] text-zinc-500 leading-normal block">
              💡 <strong>RAG Ready</strong>: Once loaded, these files support full RAG chatbot questions such as pet rules, panel risks, or interest rates immediately!
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
