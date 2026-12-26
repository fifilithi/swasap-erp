import React, { useState, useEffect } from "react";
import { 
  Server, Activity, HardDrive, ShieldAlert, Users, 
  Trash2, RefreshCw, Key, Bell, History, ArrowUpRight, 
  Database, Play, CheckCircle, Clock, AlertTriangle, Send
} from "lucide-react";
import { motion } from "motion/react";

interface SaaSSuperAdminViewProps {
  currentUser: any;
  onRefreshAll: () => Promise<void>;
}

export function SaaSSuperAdminView({ currentUser, onRefreshAll }: SaaSSuperAdminViewProps) {
  const [companies, setCompanies] = useState<any[]>([]);
  const [health, setHealth] = useState<any | null>(null);
  const [logins, setLogins] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [backups, setBackups] = useState<any[]>([]);
  
  const [activeSubTab, setActiveSubTab] = useState<"tenants" | "infrastructure" | "auditing" | "announcements" | "backups">("tenants");
  const [loading, setLoading] = useState(false);
  
  // Forms
  const [newCompany, setNewCompany] = useState({ name: "", logo: "", plan: "trial", expiresAt: "" });
  const [newAnnouncement, setNewAnnouncement] = useState({ title: "", content: "" });
  const [newBackupLabel, setNewBackupLabel] = useState("");
  const [statusMessage, setStatusMessage] = useState({ type: "success", text: "" });

  const showStatus = (text: string, type: "success" | "error" = "success") => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage({ type: "success", text: "" }), 5000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [compRes, healthRes, loginsRes, announceRes, backupRes] = await Promise.all([
        fetch("/api/saas/companies").then(r => r.json()),
        fetch("/api/saas/health").then(r => r.json()),
        fetch("/api/saas/logins").then(r => r.json()),
        fetch("/api/saas/announcements").then(r => r.json()),
        fetch("/api/saas/backups").then(r => r.json())
      ]);
      setCompanies(compRes);
      setHealth(healthRes);
      setLogins(loginsRes);
      setAnnouncements(announceRes);
      setBackups(backupRes);
    } catch (e) {
      console.error("Error loading SaaS admin data:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompany.name) return;
    try {
      const res = await fetch("/api/saas/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCompany)
      });
      if (res.ok) {
        showStatus("Company subscription profile added successfully!");
        setNewCompany({ name: "", logo: "", plan: "trial", expiresAt: "" });
        loadData();
        onRefreshAll();
      } else {
        showStatus("Failed to register company", "error");
      }
    } catch (e) {
      showStatus("Connection error", "error");
    }
  };

  const handleUpdateCompanyStatus = async (companyId: string, status: string) => {
    if (status === "deleted" && !window.confirm("CRITICAL WARNING: This will cascades-delete all users, inventory, blooms, route cards, and stage histories associated with this tenant company. This operation is irreversible. Continue?")) {
      return;
    }
    try {
      const res = await fetch("/api/saas/companies/update-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, status })
      });
      if (res.ok) {
        showStatus(`Company state updated to ${status}!`);
        loadData();
        onRefreshAll();
      }
    } catch (e) {
      showStatus("Error updating company", "error");
    }
  };

  const handleBroadcastAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnouncement.title || !newAnnouncement.content) return;
    try {
      const res = await fetch("/api/saas/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newAnnouncement, sender: "Central Cloud Super Admin" })
      });
      if (res.ok) {
        showStatus("Broadcast dispatched and real-time SSE notification sent to all active terminals!");
        setNewAnnouncement({ title: "", content: "" });
        loadData();
      }
    } catch (e) {
      showStatus("Failed to broadcast", "error");
    }
  };

  const handleTriggerBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/saas/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newBackupLabel || `Cloud Hot Backup Point` })
      });
      if (res.ok) {
        showStatus("High-integrity database snapshot captured successfully!");
        setNewBackupLabel("");
        loadData();
      }
    } catch (e) {
      showStatus("Backup generation failed", "error");
    }
  };

  const handleRestoreBackup = async (backupId: string) => {
    if (!window.confirm("CRITICAL VERIFICATION: Restoring the database will overwrite all active user sessions, production stage entries, route cards, and company profiles with the backup snapshot. Continue?")) {
      return;
    }
    try {
      const res = await fetch("/api/saas/backups/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backupId })
      });
      const data = await res.ok ? await res.json() : null;
      if (res.ok && data?.success) {
        showStatus("System cluster database restored to snapshot state successfully!", "success");
        loadData();
        onRefreshAll();
      } else {
        showStatus("Database restore failed: " + (data?.error || "Corrupted snapshot"), "error");
      }
    } catch (e) {
      showStatus("Network restoration failure", "error");
    }
  };

  return (
    <div id="saas-super-admin-root" className="space-y-6">
      {/* SaaS Branding header */}
      <div className="bg-slate-900 text-white rounded-xl p-6 border border-slate-800 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-blue-600 rounded text-[10px] font-bold uppercase tracking-wider font-mono">SaaS Core</span>
            <h1 className="text-xl font-black tracking-tight font-display uppercase">Swasap Multi-Tenant Control Panel</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Centralized self-hosted cloud virtualization terminal. Manage company database partitions, monitor active server resources, trigger failover backups, and audit logins.
          </p>
        </div>
        <button 
          onClick={loadData}
          disabled={loading}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Stats
        </button>
      </div>

      {statusMessage.text && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-3 rounded-lg text-xs font-semibold flex items-center gap-2 border ${
            statusMessage.type === "success" 
              ? "bg-emerald-950/30 border-emerald-500/20 text-emerald-400" 
              : "bg-red-950/30 border-red-500/20 text-red-400"
          }`}
        >
          {statusMessage.type === "success" ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{statusMessage.text}</span>
        </motion.div>
      )}

      {/* SaaS Sub-navigation Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto gap-2 pb-px">
        {[
          { id: "tenants", label: "Subscriber Tenants", icon: Users },
          { id: "infrastructure", label: "Infrastructure Health", icon: Server },
          { id: "auditing", label: "Sign-In Audits", icon: History },
          { id: "announcements", label: "System Announcements", icon: Bell },
          { id: "backups", label: "Snapshot Backups", icon: Database }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`px-4 py-2 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeSubTab === tab.id 
                  ? "border-blue-600 text-blue-600 font-extrabold" 
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SUBSCRIBER TENANTS TAB */}
      {activeSubTab === "tenants" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Active SaaS Instances ({companies.length})</h3>
                <span className="text-[10px] text-slate-400 font-mono">Isolated Cloud Partitions</span>
              </div>
              <div className="divide-y divide-slate-100">
                {companies.map(company => (
                  <div key={company.id} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-slate-50/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <img 
                        src={company.logo} 
                        alt="Logo" 
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg border border-slate-200 bg-slate-100 object-cover shrink-0" 
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-bold text-slate-950">{company.name}</h4>
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase font-mono ${
                            company.plan === "lifetime" 
                              ? "bg-purple-100 text-purple-700" 
                              : company.plan === "annual"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-slate-100 text-slate-700"
                          }`}>
                            {company.plan}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono">ID: <span className="text-slate-600">{company.id}</span> | Expires: {new Date(company.expiresAt).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      <span className={`px-2 py-1 rounded text-[10px] font-bold ${
                        company.status === "active" 
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200" 
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {company.status.toUpperCase()}
                      </span>

                      {company.id !== "comp-forgeline" && (
                        <div className="flex gap-1">
                          {company.status === "active" ? (
                            <button
                              onClick={() => handleUpdateCompanyStatus(company.id, "suspended")}
                              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded text-[10px] font-bold transition-all cursor-pointer"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              onClick={() => handleUpdateCompanyStatus(company.id, "active")}
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold transition-all cursor-pointer"
                            >
                              Activate
                            </button>
                          )}
                          <button
                            onClick={() => handleUpdateCompanyStatus(company.id, "deleted")}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded transition-all cursor-pointer"
                            title="Delete Tenant Completely"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Key className="w-4 h-4 text-blue-600" />
                Register New SaaS Tenant
              </h3>
              <p className="text-xs text-slate-400">Instantly spin up a separate cloud database namespace for a new enterprise client:</p>
              
              <form onSubmit={handleCreateCompany} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Company Name</label>
                  <input 
                    type="text" 
                    required
                    value={newCompany.name}
                    onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })}
                    placeholder="e.g. Scaw Metals Corp"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Custom Logo URL (Optional)</label>
                  <input 
                    type="url" 
                    value={newCompany.logo}
                    onChange={(e) => setNewCompany({ ...newCompany, logo: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">SaaS Tier Plan</label>
                    <select
                      value={newCompany.plan}
                      onChange={(e) => setNewCompany({ ...newCompany, plan: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    >
                      <option value="trial">Trial Evaluator</option>
                      <option value="monthly">Monthly Subscription</option>
                      <option value="annual">Annual Subscription</option>
                      <option value="lifetime">Lifetime License</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Expiration Date</label>
                    <input 
                      type="date"
                      value={newCompany.expiresAt}
                      onChange={(e) => setNewCompany({ ...newCompany, expiresAt: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer mt-2"
                >
                  Provision Enterprise Tenant
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* INFRASTRUCTURE HEALTH TAB */}
      {activeSubTab === "infrastructure" && health && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">CPU Workload</span>
                <span className="text-xl font-black text-slate-900">{health.cpuLoad.percentage}</span>
                <span className="text-[9px] text-slate-400 block">{health.cpuLoad.cores} Host Cores Allocated</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">RAM Consumed</span>
                <span className="text-xl font-black text-slate-900">{health.memoryUsage.used}</span>
                <span className="text-[9px] text-slate-400 block">Of {health.memoryUsage.total} Cloud Container Limit</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Persistent Storage</span>
                <span className="text-xl font-black text-slate-900">{health.storage.used}</span>
                <span className="text-[9px] text-slate-400 block">Of {health.storage.total} Block volume</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Database Size</span>
                <span className="text-xl font-black text-slate-900">{health.databaseSize}</span>
                <span className="text-[9px] text-emerald-600 font-bold block">{health.activeConnections} Active Tenants Online</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-500 animate-pulse" />
                Live Node Diagnostics &amp; Ingress Stats
              </h3>
              <span className="text-[10px] text-emerald-600 font-extrabold font-mono uppercase">● CLUSTER OPERATIONAL</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600">
              <div className="space-y-2.5 bg-slate-50 p-4 rounded-lg">
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-semibold">Node JS Execution Engine</span>
                  <span className="font-mono text-slate-900">v20.12.2 LTS</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-semibold">Uptime</span>
                  <span className="font-mono text-slate-900">{Math.floor(health.uptime / 3600)}h {Math.floor((health.uptime % 3600) / 60)}m {Math.floor(health.uptime % 60)}s</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">JSON Database Location</span>
                  <span className="font-mono text-blue-600 truncate max-w-[200px]">/database.json</span>
                </div>
              </div>

              <div className="space-y-2.5 bg-slate-50 p-4 rounded-lg">
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-semibold">WS/SSE Client Connections</span>
                  <span className="font-mono text-emerald-600 font-bold">{health.activeConnections} Connections open</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-semibold">Real-Time Sync Sockets</span>
                  <span className="font-mono text-slate-900">Connected</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Ingress Invalidation Cache</span>
                  <span className="font-mono text-slate-500">Bypassed (Strict DB Isolation)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIGN-IN AUDITS TAB */}
      {activeSubTab === "auditing" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
              <History className="w-4 h-4 text-indigo-500" />
              Tenant Login Audit Logs
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">Traceable Operator Sign-Ins</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-400 uppercase font-bold text-[9px] tracking-wider">
                  <th className="p-3">User</th>
                  <th className="p-3">Email Address</th>
                  <th className="p-3">Company Partition</th>
                  <th className="p-3">IP Address</th>
                  <th className="p-3 text-right">Login Date/Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600 font-medium">
                {logins.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-400 font-semibold italic">No recent login session logs found.</td>
                  </tr>
                ) : (
                  logins.map(log => (
                    <tr key={log.id} className="hover:bg-slate-50/40">
                      <td className="p-3 font-bold text-slate-900">{log.userName}</td>
                      <td className="p-3 font-mono">{log.email}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded font-semibold text-[10px]">
                          {log.companyName}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-slate-500">{log.ipAddress}</td>
                      <td className="p-3 text-right font-mono text-slate-400">{new Date(log.timestamp).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SYSTEM ANNOUNCEMENTS TAB */}
      {activeSubTab === "announcements" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Sent Announcements Broadcasts ({announcements.length})</h3>
              </div>
              <div className="p-5 space-y-4 divide-y divide-slate-100">
                {announcements.length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-6">No central notices have been issued yet.</p>
                ) : (
                  announcements.map((announce, idx) => (
                    <div key={announce.id} className={`pt-4 first:pt-0 ${idx > 0 ? "border-t border-slate-100" : ""}`}>
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">{announce.title}</h4>
                          <span className="text-[9px] text-slate-400 font-mono">Dispatched by: {announce.sender} | {new Date(announce.timestamp).toLocaleString()}</span>
                        </div>
                        <span className="px-2 py-0.5 bg-red-50 text-red-700 rounded text-[9px] font-bold border border-red-100 flex items-center gap-1 shrink-0 animate-pulse">
                          <Bell className="w-2.5 h-2.5" /> LIVE Notice
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-2 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">{announce.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Bell className="w-4 h-4 text-blue-600" />
                Broadcast New Notice
              </h3>
              <p className="text-xs text-slate-400">Broadcast a high-priority system warning to all logged-in company tenants. A push notification alert will pop up on their screen instantly:</p>
              
              <form onSubmit={handleBroadcastAnnouncement} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Announcement Title</label>
                  <input 
                    type="text" 
                    required
                    value={newAnnouncement.title}
                    onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                    placeholder="e.g. Schedule Maintenance"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Notice Body Content</label>
                  <textarea 
                    required
                    rows={4}
                    value={newAnnouncement.content}
                    onChange={(e) => setNewAnnouncement({ ...newAnnouncement, content: e.target.value })}
                    placeholder="Provide details about system downtime, updates, or instructions..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>

                <button 
                  type="submit" 
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Dispatch Alert
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* SNAPSHOT BACKUPS TAB */}
      {activeSubTab === "backups" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Available Cluster Backup Restore Points ({backups.length})</h3>
                <span className="text-[10px] text-slate-400 font-mono">1-Click Fallback Recovery</span>
              </div>
              <div className="divide-y divide-slate-100">
                {backups.length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-6">No snapshot restore points available.</p>
                ) : (
                  backups.map(backup => (
                    <div key={backup.id} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 shrink-0">
                          <Database className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-sm font-bold text-slate-900">{backup.label}</h4>
                            <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[8px] font-black uppercase font-mono">
                              Verified
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-mono">ID: {backup.id} | Size: {backup.size} | Created: {new Date(backup.timestamp).toLocaleString()}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRestoreBackup(backup.id)}
                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-indigo-700" />
                        Restore Point
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Database className="w-4 h-4 text-blue-600" />
                Capture Database Snapshot
              </h3>
              <p className="text-xs text-slate-400">Generate a comprehensive, high-integrity restorable state point of the entire cluster right now. Captures all tenants, configurations, and inventory records:</p>
              
              <form onSubmit={handleTriggerBackup} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Backup Snapshot Label</label>
                  <input 
                    type="text" 
                    required
                    value={newBackupLabel}
                    onChange={(e) => setNewBackupLabel(e.target.value)}
                    placeholder="e.g. Pre-Upgrade Backup"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>

                <button 
                  type="submit" 
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <Database className="w-3.5 h-3.5" /> Capture Snapshot
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
