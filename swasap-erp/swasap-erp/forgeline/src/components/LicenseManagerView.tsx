import React, { useState } from "react";
import { 
  KeyRound, Plus, ShieldCheck, ShieldAlert, Copy, RefreshCw, X, AlertTriangle 
} from "lucide-react";
import { LicenseKey } from "../types";

interface LicenseManagerViewProps {
  licenseKeys: any[];
  currentUser: any;
  onGenerateKey: (data: { durationDays: number; assignedEmail?: string }) => Promise<any>;
  onToggleLicense: (id: string, action: string) => Promise<any>;
}

export function LicenseManagerView({ licenseKeys, currentUser, onGenerateKey, onToggleLicense }: LicenseManagerViewProps) {
  const [duration, setDuration] = useState(30);
  const [assignedEmail, setAssignedEmail] = useState("");
  const [generatedKeyResult, setGeneratedKeyResult] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setGeneratedKeyResult(null);

    try {
      const res = await onGenerateKey({
        durationDays: duration,
        assignedEmail: assignedEmail.trim() || undefined
      });
      setGeneratedKeyResult(res.key);
      setAssignedEmail("");
    } catch (err: any) {
      setError(err.message || "Failed to generate license key.");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard: " + text);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 font-display">SaaS License Manager</h1>
        <p className="text-slate-500 text-xs mt-0.5">Generate activation product keys, manage trial lengths, audit activations, and suspend client instances.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Generate Form */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-950 font-display flex items-center gap-1.5">
            <KeyRound className="w-5 h-5 text-blue-600" />
            Generate Product Activation Key
          </h2>

          <form onSubmit={handleGenerate} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-lg">
                {error}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-500">License Duration (Days)</label>
              <select 
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value) || 30)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
              >
                <option value={10}>10 Days (Standard Trial extension)</option>
                <option value={30}>30 Days (1 Month Starter)</option>
                <option value={90}>90 Days (Quarterly corporate)</option>
                <option value={365}>365 Days (Annual Enterprise)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-500">Assign To Client Email (Optional)</label>
              <input 
                type="email"
                placeholder="e.g. steelworks@outlook.com"
                value={assignedEmail}
                onChange={(e) => setAssignedEmail(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
              />
              <p className="text-[10px] text-slate-400">Leave empty to generate a floating generic product key.</p>
            </div>

            <button 
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
            >
              Generate Serial Key
            </button>
          </form>

          {generatedKeyResult && (
            <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-lg space-y-2 text-xs">
              <div className="font-bold text-emerald-800 uppercase text-[9px] tracking-wider">Success! Serial Key Ready:</div>
              <div className="p-2.5 bg-white border border-emerald-200 rounded font-mono font-bold text-slate-800 text-center text-sm tracking-widest flex items-center justify-between">
                <span>{generatedKeyResult}</span>
                <button onClick={() => copyToClipboard(generatedKeyResult)} className="text-blue-600 hover:text-blue-800">
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Keys List */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-950 font-display">Active Product Keys Directory</h2>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <th className="p-3">Product Serial Key</th>
                  <th className="p-3">Assigned Email</th>
                  <th className="p-3">Expires In</th>
                  <th className="p-3">Activation User</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-mono">
                {licenseKeys.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-3 py-6 text-center text-slate-400 font-sans italic">
                      No licenses found. Generated keys will list here.
                    </td>
                  </tr>
                ) : (
                  licenseKeys.map(k => (
                    <tr key={k.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-bold text-slate-900 tracking-wider">{k.key}</td>
                      <td className="p-3 font-sans text-slate-600">{k.assignedEmail || <span className="text-slate-400">Floating</span>}</td>
                      <td className="p-3 font-semibold text-slate-600">{k.durationDays} Days</td>
                      <td className="p-3 font-sans text-slate-600">{k.activatedBy || <span className="text-slate-400 italic">Unassigned</span>}</td>
                      <td className="p-3 font-sans">
                        <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold ${
                          k.status === "Unused" 
                            ? "bg-slate-100 text-slate-700 border border-slate-300"
                            : k.status === "Active"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                        }`}>
                          {k.status}
                        </span>
                      </td>
                      <td className="p-3 text-right font-sans">
                        {k.status === "Active" ? (
                          <button 
                            onClick={() => onToggleLicense(k.id, "suspend")}
                            className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded text-[10px] font-bold"
                          >
                            Suspend
                          </button>
                        ) : k.status === "Suspended" ? (
                          <button 
                            onClick={() => onToggleLicense(k.id, "activate")}
                            className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200 rounded text-[10px] font-bold"
                          >
                            Unsuspend
                          </button>
                        ) : (
                          <span className="text-slate-400 italic text-[10px]">Ready</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
