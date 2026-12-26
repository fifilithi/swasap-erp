import React, { useState, useEffect } from "react";
import { 
  Building2, Camera, CreditCard, ShieldCheck, Users, 
  Key, PlusCircle, Trash2, ArrowUpRight, CheckCircle, 
  AlertTriangle, DollarSign, Download, Lock, RefreshCw
} from "lucide-react";
import { motion } from "motion/react";

interface TenantPortalViewProps {
  currentUser: any;
  onRefreshAll: () => Promise<void>;
}

export function TenantPortalView({ currentUser, onRefreshAll }: TenantPortalViewProps) {
  const [tenantProfile, setTenantProfile] = useState<any | null>(null);
  const [billingList, setBillingList] = useState<any[]>([]);
  const [tenantUsers, setTenantUsers] = useState<any[]>([]);
  const [tenantLicenses, setTenantLicenses] = useState<any[]>([]);

  const [activeSubTab, setActiveSubTab] = useState<"profile" | "billing" | "users" | "licenses">("profile");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: "success", text: "" });

  // Forms
  const [profileForm, setProfileForm] = useState({ name: "", logo: "" });
  const [newUserForm, setNewUserForm] = useState({ name: "", email: "", role: "operator", department: "Cutting", password: "" });
  const [newLicenseKeyInput, setNewLicenseKeyInput] = useState("");

  const showStatus = (text: string, type: "success" | "error" = "success") => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage({ type: "success", text: "" }), 5000);
  };

  const loadData = async () => {
    setLoading(true);
    const tenantId = currentUser.tenantId || "comp-forgeline";
    try {
      const [profileRes, billingRes, usersRes, licensesRes] = await Promise.all([
        fetch(`/api/saas/tenant/profile?tenantId=${tenantId}`).then(r => r.json()),
        fetch(`/api/saas/tenant/billing?tenantId=${tenantId}`).then(r => r.json()),
        fetch(`/api/users?tenantId=${tenantId}`).then(r => r.json()),
        fetch(`/api/licenses?tenantId=${tenantId}`).then(r => r.json())
      ]);

      setTenantProfile(profileRes);
      setProfileForm({ name: profileRes.name || "", logo: profileRes.logo || "" });
      setBillingList(billingRes);
      setTenantUsers(usersRes);
      setTenantLicenses(licensesRes);
    } catch (e) {
      console.error("Error loading tenant details:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const tenantId = currentUser.tenantId || "comp-forgeline";
    try {
      const res = await fetch(`/api/saas/tenant/profile?tenantId=${tenantId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm)
      });
      if (res.ok) {
        showStatus("Company profile and branding logo saved successfully!");
        loadData();
        onRefreshAll();
      } else {
        showStatus("Failed to update profile", "error");
      }
    } catch (e) {
      showStatus("Connection error", "error");
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const tenantId = currentUser.tenantId || "comp-forgeline";
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newUserForm, tenantId })
      });
      const data = await res.json();
      if (res.ok) {
        showStatus("Company operator/manager account created successfully!");
        setNewUserForm({ name: "", email: "", role: "operator", department: "Cutting", password: "" });
        loadData();
      } else {
        showStatus(data.error || "Failed to create user", "error");
      }
    } catch (e) {
      showStatus("Server connection failed", "error");
    }
  };

  const handleActivateLicenseKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLicenseKeyInput) return;
    const tenantId = currentUser.tenantId || "comp-forgeline";
    try {
      // Direct local license check
      const res = await fetch("/api/auth/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productKey: newLicenseKeyInput, email: currentUser.email, tenantId })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showStatus("SaaS Multi-Seat License registered and activated successfully!");
        setNewLicenseKeyInput("");
        loadData();
        onRefreshAll();
      } else {
        showStatus(data.error || "Invalid license key", "error");
      }
    } catch (e) {
      showStatus("Activation request failed", "error");
    }
  };

  return (
    <div id="tenant-portal-root" className="space-y-6">
      {/* SaaS branding header */}
      <div className="bg-slate-900 text-white rounded-xl p-6 border border-slate-800 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          {tenantProfile?.logo ? (
            <img 
              src={tenantProfile.logo} 
              alt="Tenant Logo" 
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-xl object-cover bg-white border border-slate-800 shrink-0" 
            />
          ) : (
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6 text-white" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 bg-blue-600/30 text-blue-400 border border-blue-500/20 rounded text-[9px] font-bold uppercase tracking-wider font-mono">Company Workspace</span>
              <h1 className="text-xl font-black tracking-tight font-display uppercase">{tenantProfile?.name || "My Company"}</h1>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Configure your organization profile, view billing statements history, and securely add company users.
            </p>
          </div>
        </div>
        <button 
          onClick={loadData}
          disabled={loading}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Profile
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

      {/* Local Tenant Navigation Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto gap-2 pb-px">
        {[
          { id: "profile", label: "Branding & Logo", icon: Building2 },
          { id: "billing", label: "Subscription & Invoices", icon: CreditCard },
          { id: "users", label: "My Team Directory", icon: Users },
          { id: "licenses", label: "Workspace Keys", icon: Key }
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

      {/* BRANDING PROFILE TAB */}
      {activeSubTab === "profile" && tenantProfile && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Organization Profile</h3>
              
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Company Legal Name</label>
                    <input 
                      type="text" 
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Branding Logo URL</label>
                    <input 
                      type="url" 
                      required
                      value={profileForm.logo}
                      onChange={(e) => setProfileForm({ ...profileForm, logo: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button 
                    type="submit" 
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
                  >
                    Save Profile Branding
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 text-center">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Live Branding Preview</h3>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col items-center gap-3">
                <img 
                  src={profileForm.logo || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=120&h=120&fit=crop"} 
                  alt="Logo preview" 
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-2xl object-cover bg-white shadow-md border border-slate-200"
                  onError={(e) => {
                    // Fallback
                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=120&h=120&fit=crop";
                  }}
                />
                <div>
                  <span className="font-extrabold text-sm text-slate-900 block">{profileForm.name || "Enterprise Tenant"}</span>
                  <span className="text-[10px] text-slate-400 font-mono">Dynamic Tenant Isolated Instance</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BILLING AND SUBSCRIPTION TAB */}
      {activeSubTab === "billing" && tenantProfile && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <CreditCard className="w-4 h-4 text-indigo-500" />
                Active Subscription Plan
              </h3>
              
              <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Tier</span>
                  <span className="px-2 py-0.5 bg-indigo-600 text-white rounded text-[9px] font-black uppercase font-mono tracking-wider">
                    {tenantProfile.plan}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Status</span>
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> ACTIVE
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Renewal Date</span>
                  <span className="font-mono text-xs font-bold text-indigo-950">{new Date(tenantProfile.expiresAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg text-[10px] text-slate-400 leading-relaxed">
                Billing cycles are processed automatically by the self-hosted cloud billing server. To update your plan, contact your system vendor or super admin.
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Historical Invoices History</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-400 uppercase font-bold text-[9px] tracking-wider">
                      <th className="p-3">Invoice Number</th>
                      <th className="p-3">Billed Date</th>
                      <th className="p-3">Tier Descr</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600 font-medium">
                    {billingList.map(inv => (
                      <tr key={inv.invoiceNo} className="hover:bg-slate-50/40">
                        <td className="p-3 font-mono font-bold text-slate-900">{inv.invoiceNo}</td>
                        <td className="p-3 font-mono">{inv.date}</td>
                        <td className="p-3">{inv.plan} WORKSPACE PLAN</td>
                        <td className="p-3 font-bold text-slate-950">{inv.amount}</td>
                        <td className="p-3 text-right">
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[9px] font-extrabold border border-emerald-200">
                            {inv.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TEAM USERS TAB */}
      {activeSubTab === "users" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Workspace Users ({tenantUsers.length})</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {tenantUsers.map(user => (
                  <div key={user.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs uppercase font-mono">
                        {user.name.slice(0, 2)}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-950">{user.name}</h4>
                        <span className="text-[10px] text-slate-400 font-mono block">{user.email} | {user.department || "No Department"}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase font-mono ${
                        user.role === "admin" 
                          ? "bg-red-50 text-red-700 border border-red-100" 
                          : user.role === "manager" 
                            ? "bg-amber-50 text-amber-700 border border-amber-100"
                            : "bg-blue-50 text-blue-700 border border-blue-100"
                      }`}>
                        {user.role}
                      </span>
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[9px] font-bold uppercase font-mono">
                        {user.status || "active"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <PlusCircle className="w-4 h-4 text-blue-600" />
                Add Workspace Operator
              </h3>
              <p className="text-xs text-slate-400">Register and authorize a new manufacturing operator or quality manager in your isolated team:</p>
              
              <form onSubmit={handleCreateUser} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Full Name</label>
                  <input 
                    type="text" 
                    required
                    value={newUserForm.name}
                    onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                    placeholder="e.g. Sipho Nkosi"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
                  <input 
                    type="email" 
                    required
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    placeholder="sipho@company.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Role</label>
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    >
                      <option value="operator">Operator</option>
                      <option value="manager">QC Manager</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Department</label>
                    <input 
                      type="text"
                      required
                      value={newUserForm.department}
                      onChange={(e) => setNewUserForm({ ...newUserForm, department: e.target.value })}
                      placeholder="Cutting"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Password</label>
                  <input 
                    type="password" 
                    required
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none"
                  />
                </div>

                <button 
                  type="submit" 
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  Create User
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* LICENSES TAB */}
      {activeSubTab === "licenses" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Registered Workspace License Keys</h3>
              </div>
              <div className="divide-y divide-slate-100 font-mono text-xs">
                {tenantLicenses.length === 0 ? (
                  <p className="p-6 text-slate-400 italic text-center font-sans">No workspace keys declared for this tenant.</p>
                ) : (
                  tenantLicenses.map(license => (
                    <div key={license.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                      <div>
                        <span className="font-extrabold text-slate-900 block">{license.key}</span>
                        <span className="text-[9px] text-slate-400 uppercase tracking-wider font-sans font-bold">Assigned Seat: {license.assignedToUser || "Floating seat"}</span>
                      </div>
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[9px] font-black font-sans uppercase">
                        {license.status.toUpperCase()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Key className="w-4 h-4 text-blue-600" />
                Register License Key
              </h3>
              <p className="text-xs text-slate-400">Activate a seat limit or unlock lifetime features on this tenant workspace instance:</p>
              
              <form onSubmit={handleActivateLicenseKey} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">SaaS Activation Key</label>
                  <input 
                    type="text" 
                    required
                    value={newLicenseKeyInput}
                    onChange={(e) => setNewLicenseKeyInput(e.target.value)}
                    placeholder="e.g. SaaS-LIFE-XXXX-XXXX"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-center tracking-wider font-mono focus:outline-none focus:border-blue-600 uppercase"
                  />
                </div>

                <button 
                  type="submit" 
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  Activate License Key
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
