import React, { useState, useEffect } from "react";
import { 
  Bot, LayoutDashboard, Layers, ClipboardList, Package, ShieldCheck, 
  SearchCode, Truck, KeyRound, Users, LogOut, Lock, CheckCircle, 
  HelpCircle, AlertCircle, FileText, BadgeCheck, Wrench, Building2,
  ArrowRightLeft, ClipboardCheck, Cloud, Server
} from "lucide-react";

// Components Imports
import { DashboardView } from "./components/DashboardView";
import { BloomStockView } from "./components/BloomStockView";
import { RouteCardsView } from "./components/RouteCardsView";
import { InventoryView } from "./components/InventoryView";
import { QualityView } from "./components/QualityView";
import { TraceabilityView } from "./components/TraceabilityView";
import { DispatchView } from "./components/DispatchView";
import { LicenseManagerView } from "./components/LicenseManagerView";
import { UserAccountsView } from "./components/UserAccountsView";
import { PriorityPeteView } from "./components/PriorityPeteView";
import { PrintCertificateView } from "./components/PrintCertificateView";
import { EnterpriseEngineeringView } from "./components/EnterpriseEngineeringView";
import { MoveMaterialView } from "./components/MoveMaterialView";
import { SwasapSubmissionView } from "./components/SwasapSubmissionView";
import { SystemSyncMigrationView } from "./components/SystemSyncMigrationView";
import { SaaSSuperAdminView } from "./components/SaaSSuperAdminView";
import { TenantPortalView } from "./components/TenantPortalView";

import { 
  User, BloomStock, RouteCard, StageHistory, InventoryItem, 
  QualityInspection, DispatchRecord, LicenseKey, ActivityLog, MasterConfig 
} from "./types";

export default function App() {
  // Global auth state
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [authTab, setAuthTab] = useState<"login" | "register" | "tenant-register">("login");
  const [loginForm, setLoginForm] = useState({ email: "alecmshengu@outlook.com", password: "Admin123!" });
  const [registerForm, setRegisterForm] = useState({ name: "", email: "", password: "", role: "operator", department: "Cutting" });
  const [tenantRegisterForm, setTenantRegisterForm] = useState({
    companyName: "",
    logo: "",
    plan: "trial",
    adminName: "",
    adminEmail: "",
    adminPassword: ""
  });
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  // Product Key activation form
  const [activationKey, setActivationKey] = useState("");
  const [activationError, setActivationError] = useState("");
  const [activationSuccess, setActivationSuccess] = useState("");

  // Core collections
  const [blooms, setBlooms] = useState<BloomStock[]>([]);
  const [routeCards, setRouteCards] = useState<RouteCard[]>([]);
  const [inspections, setInspections] = useState<QualityInspection[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [dispatchRecords, setDispatchRecords] = useState<DispatchRecord[]>([]);
  const [licenseKeys, setLicenseKeys] = useState<LicenseKey[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [masterConfig, setMasterConfig] = useState<MasterConfig | null>(null);

  // Active view tab
  const [activeTab, setActiveTab] = useState("dashboard");

  // Multi-Company Tenant Mode
  const [isMultiCompanyMode, setIsMultiCompanyMode] = useState(true);
  const [activeTenantId, setActiveTenantId] = useState<string>(() => {
    return localStorage.getItem("active_tenant_id") || "comp-forgeline";
  });
  const [availableCompanies, setAvailableCompanies] = useState<any[]>([]);

  const fetchCompanies = async () => {
    try {
      const res = await fetch("/api/saas/companies");
      if (res.ok) {
        const data = await res.json();
        setAvailableCompanies(data);
      }
    } catch (e) {
      console.error("Error loading SaaS companies:", e);
    }
  };

  // Intercept window.fetch to automatically include multi-tenant active ID header
  useEffect(() => {
    const originalFetch = window.fetch;
    const customFetch = async function(input: RequestInfo | URL, init?: RequestInit) {
      const currentActiveId = localStorage.getItem("active_tenant_id") || "comp-forgeline";
      const headers = new Headers(init?.headers || {});
      if (!headers.has("X-Tenant-ID")) {
        headers.set("X-Tenant-ID", currentActiveId);
      }
      return originalFetch(input, { ...init, headers });
    };

    try {
      Object.defineProperty(window, "fetch", {
        value: customFetch,
        configurable: true,
        writable: true,
        enumerable: true
      });
    } catch (e) {
      console.warn("Could not intercept window.fetch via Object.defineProperty:", e);
      try {
        (window as any).fetch = customFetch;
      } catch (err2) {
        console.error("Failed to intercept window.fetch completely:", err2);
      }
    }

    return () => {
      try {
        Object.defineProperty(window, "fetch", {
          value: originalFetch,
          configurable: true,
          writable: true,
          enumerable: true
        });
      } catch (e) {
        try {
          (window as any).fetch = originalFetch;
        } catch (err2) {
          // ignore
        }
      }
    };
  }, [activeTenantId]);

  useEffect(() => {
    localStorage.setItem("active_tenant_id", activeTenantId);
    if (currentUser) {
      fetchAllCollections();
      fetchCompanies();
    }
  }, [activeTenantId]);

  // Print certificates modals
  const [printModal, setPrintModal] = useState<{
    isOpen: boolean;
    type: "route-card" | "quality-cert";
    routeCard: RouteCard | null;
    bloom: BloomStock | null;
    inspection: QualityInspection | null;
  } | null>(null);

  // Load user from local storage
  useEffect(() => {
    const saved = localStorage.getItem("forgeline_user");
    if (saved) {
      try {
        const u = JSON.parse(saved);
        setCurrentUser(u);
        setActiveTenantId(u.tenantId || "comp-forgeline");
      } catch (e) {
        localStorage.removeItem("forgeline_user");
      }
    }
  }, []);

  // Fetch collections when user changes or updates occur
  useEffect(() => {
    if (currentUser) {
      fetchAllCollections();
    }
  }, [currentUser]);

  const fetchAllCollections = async () => {
    try {
      const [
        bloomsRes, routeRes, qualRes, invRes, dispRes, licRes, usersRes, logsRes, confRes
      ] = await Promise.all([
        fetch("/api/blooms").then(r => r.json()),
        fetch("/api/route-cards").then(r => r.json()),
        fetch("/api/quality").then(r => r.json()),
        fetch("/api/inventory").then(r => r.json()),
        fetch("/api/dispatch").then(r => r.json()),
        fetch("/api/licenses").then(r => r.json()),
        fetch("/api/users").then(r => r.json()),
        fetch("/api/activity-logs").then(r => r.json()),
        fetch("/api/master-config").then(r => r.json())
      ]);

      setBlooms(bloomsRes);
      setRouteCards(routeRes);
      setInspections(qualRes);
      setInventory(invRes);
      setDispatchRecords(dispRes);
      setLicenseKeys(licRes);
      setUsers(usersRes);
      setActivityLogs(logsRes);
      setMasterConfig(confRes);
    } catch (err) {
      console.error("Error refreshing ERP data collections:", err);
    }
  };

  // Auth Submit Handlers
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login credentials invalid.");
      }
      setCurrentUser(data.user);
      setActiveTenantId(data.user.tenantId || "comp-forgeline");
      localStorage.setItem("forgeline_user", JSON.stringify(data.user));
    } catch (err: any) {
      setAuthError(err.message);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registerForm)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to register profile.");
      }
      setAuthSuccess("Profile registered successfully! You can now log in.");
      setLoginForm({ email: registerForm.email, password: registerForm.password });
      setAuthTab("login");
    } catch (err: any) {
      setAuthError(err.message);
    }
  };

  const handleTenantRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    try {
      const res = await fetch("/api/saas/register-company", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tenantRegisterForm)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Tenant self-registration failed.");
      }
      setAuthSuccess(`SaaS Workspace registered! Tenant ID ${data.tenantId} allocated successfully! You can now log in using your admin credentials.`);
      setLoginForm({ email: tenantRegisterForm.adminEmail, password: tenantRegisterForm.adminPassword });
      setAuthTab("login");
    } catch (err: any) {
      setAuthError(err.message);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("forgeline_user");
    setActiveTab("dashboard");
    setLoginForm({ email: "", password: "" });
  };

  // Activate Serial Key Gate
  const handleActivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActivationError("");
    setActivationSuccess("");
    if (!activationKey.trim()) return;

    try {
      const res = await fetch("/api/licenses/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: currentUser.email, key: activationKey.trim() })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Activation failed.");
      }
      setActivationSuccess(data.message || "Activation approved!");
      // reload logged in user status
      const loginRes = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: currentUser.email, password: loginForm.password || "Admin123!" }) // fallback if prefilled
      });
      const loginData = await loginRes.json();
      if (loginRes.ok) {
        setCurrentUser(loginData.user);
        localStorage.setItem("forgeline_user", JSON.stringify(loginData.user));
      }
    } catch (err: any) {
      setActivationError(err.message);
    }
  };

  // Operation Triggers
  const handleReceiveBloom = async (data: any) => {
    if (!data) {
      await fetchAllCollections();
      return { success: true };
    }
    const res = await fetch("/api/blooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, enteredBy: currentUser.name })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Failed to log bloom stock.");
    fetchAllCollections();
    return result;
  };

  const handleImportBloomsBulk = async (items: any[]) => {
    const res = await fetch("/api/blooms/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, enteredBy: currentUser.name })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Spreadsheet import rejected.");
    fetchAllCollections();
    return result;
  };

  const handleCreateRouteCard = async (data: any) => {
    const res = await fetch("/api/route-cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, enteredBy: currentUser.name })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Failed to create Route Card.");
    fetchAllCollections();
    return result;
  };

  const handleMoveStage = async (data: any) => {
    const res = await fetch("/api/route-cards/move", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Failed to process material movement.");
    fetchAllCollections();
    return result;
  };

  const handleCancelRouteCard = async (id: string) => {
    const res = await fetch("/api/route-cards/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, actorName: currentUser.name })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Failed to cancel route card.");
    fetchAllCollections();
    return result;
  };

  const handleAddItem = async (data: any) => {
    const res = await fetch("/api/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Failed to save inventory item.");
    fetchAllCollections();
    return result;
  };

  const handleImportInventoryBulk = async (items: any[]) => {
    const res = await fetch("/api/inventory/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, enteredBy: currentUser.name })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Inventory spreadsheet import rejected.");
    fetchAllCollections();
    return result;
  };

  const handleAddInspection = async (data: any) => {
    const res = await fetch("/api/quality", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, inspectorName: currentUser.name })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Failed to record QA certificate.");
    fetchAllCollections();
    return result;
  };

  const handleDispatchAxles = async (data: any) => {
    const res = await fetch("/api/dispatch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Failed to release dispatch consignment.");
    fetchAllCollections();
    return result;
  };

  const handleFetchTraceability = async (rcId: string) => {
    const res = await fetch(`/api/traceability/${rcId}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Route card genealogy not resolved.");
    return data;
  };

  // AI assistant proxy
  const handleSendChat = async (prompt: string): Promise<string> => {
    const res = await fetch("/api/priority-pete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskDescription: prompt })
    });
    const data = await res.json();
    return data.aiOutput || "No feedback generated from Priority Pete.";
  };

  // Admin and Key Manager Triggers
  const handleGenerateKey = async (data: any) => {
    const res = await fetch("/api/licenses/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: data.durationDays === 365 ? "annual" : data.durationDays === 9999 ? "permanent" : "single",
        maxActivations: 1,
        actorName: currentUser.name,
        customKey: ""
      })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Failed to generate floating key.");
    fetchAllCollections();
    return result;
  };

  const handleToggleLicense = async (id: string, action: string) => {
    const res = await fetch("/api/licenses/update-status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: action === "suspend" ? "suspended" : "active", actorName: currentUser.name })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Failed to modify license key status.");
    fetchAllCollections();
    return result;
  };

  const handleAdminAction = async (targetUserId: string, action: string, profileData?: any) => {
    let endpoint = "/api/users/update-status";
    let payload: any = { userId: targetUserId, actorId: currentUser.id, actorName: currentUser.name };

    if (action === "lock") {
      payload.status = "disabled";
    } else if (action === "unlock") {
      payload.status = "active";
    } else if (action === "resetTrial") {
      endpoint = "/api/users/reset-trial";
    } else if (action === "delete") {
      endpoint = "/api/users/delete";
    } else if (action === "updateProfile") {
      endpoint = "/api/users/update-profile";
      payload = {
        userId: targetUserId,
        name: profileData?.name,
        email: profileData?.email,
        role: profileData?.role,
        department: profileData?.department,
        actorId: currentUser.id,
        actorName: currentUser.name
      };
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Failed to execute administrative action.");
    fetchAllCollections();
    return result;
  };

  // CSV Report Generator
  const handleExportToCSV = (tab: string) => {
    let dataset: any[] = [];
    let filename = "report";

    if (tab === "blooms") {
      dataset = blooms;
      filename = "raw_bloom_stock_report";
    } else if (tab === "routeCards") {
      dataset = routeCards;
      filename = "manufacturing_route_cards_report";
    } else if (tab === "inventory") {
      dataset = inventory;
      filename = "consumables_finished_inventory_report";
    } else if (tab === "inspections") {
      dataset = inspections;
      filename = "quality_ncr_inspections_report";
    }

    if (dataset.length === 0) {
      alert("No active data found to export.");
      return;
    }

    const headers = Object.keys(dataset[0]).join(",");
    const rows = dataset.map(item => {
      return Object.values(item).map(val => {
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      }).join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Trigger Print Traveler Document
  const handlePrintDocument = (type: "route-card" | "quality-cert", targetId: string) => {
    const rc = routeCards.find(r => r.id === targetId || r.routeCardNumber === targetId);
    if (!rc) {
      alert("Selected production Route Card not resolved.");
      return;
    }
    const bl = blooms.find(b => b.id === rc.materialId) || null;
    const insp = inspections.find(i => i.routeCardId === rc.id) || null;

    setPrintModal({
      isOpen: true,
      type,
      routeCard: rc,
      bloom: bl,
      inspection: insp,
    });
  };

  // Unauthenticated Layout
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
        <div className="max-w-md w-full mx-auto space-y-8 bg-slate-950 p-8 rounded-2xl border border-slate-800 shadow-2xl">
          <div className="text-center">
            <div className="inline-flex items-center justify-center p-3 bg-blue-900/40 text-blue-400 rounded-xl mb-4 border border-blue-500/30">
              <Layers className="w-8 h-8" />
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white font-display">Forging Line ERP v2.0</h2>
            <p className="mt-2 text-xs text-slate-400">Enterprise Heavy Axle Manufacturing, Metallurgy Cast Verification &amp; Traceability System.</p>
          </div>

          {/* Toggle Tab */}
          <div className="flex border-b border-slate-800 text-center text-[10px] sm:text-xs">
            <button 
              onClick={() => { setAuthTab("login"); setAuthError(""); setAuthSuccess(""); }}
              className={`flex-1 py-2.5 font-bold uppercase tracking-wider text-center transition-colors ${
                authTab === "login" ? "text-blue-500 border-b-2 border-blue-500 font-extrabold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Login
            </button>
            <button 
              onClick={() => { setAuthTab("register"); setAuthError(""); setAuthSuccess(""); }}
              className={`flex-1 py-2.5 font-bold uppercase tracking-wider text-center transition-colors ${
                authTab === "register" ? "text-blue-500 border-b-2 border-blue-500 font-extrabold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Join Team
            </button>
            <button 
              onClick={() => { setAuthTab("tenant-register"); setAuthError(""); setAuthSuccess(""); }}
              className={`flex-1 py-2.5 font-bold uppercase tracking-wider text-center transition-colors ${
                authTab === "tenant-register" ? "text-blue-500 border-b-2 border-blue-500 font-extrabold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              New Company
            </button>
          </div>

          {authError && (
            <div className="p-3 bg-red-950/50 border border-red-500/30 text-red-400 text-xs font-semibold rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4.5 h-4.5 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {authSuccess && (
            <div className="p-3 bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-xs font-semibold rounded-lg flex items-center gap-2">
              <CheckCircle className="w-4.5 h-4.5 shrink-0" />
              <span>{authSuccess}</span>
            </div>
          )}

          {authTab === "login" ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
                <input 
                  type="email" 
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  placeholder="alecmshengu@outlook.com"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Access Password</label>
                <input 
                  type="password" 
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>

              <button 
                type="submit" 
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-lg"
              >
                Sign In
              </button>
            </form>
          ) : authTab === "register" ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full Employee Name</label>
                <input 
                  type="text" 
                  required
                  value={registerForm.name}
                  onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                  placeholder="e.g. Sipho Nkosi"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Work Email Address</label>
                <input 
                  type="email" 
                  required
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                  placeholder="sipho@forgeline.com"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">System Role</label>
                  <select
                    value={registerForm.role}
                    onChange={(e) => setRegisterForm({ ...registerForm, role: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm"
                  >
                    <option value="operator">Operator</option>
                    <option value="manager">QC Manager</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Department</label>
                  <input 
                    type="text"
                    required
                    value={registerForm.department}
                    onChange={(e) => setRegisterForm({ ...registerForm, department: e.target.value })}
                    placeholder="Cutting"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Secret Password</label>
                <input 
                  type="password" 
                  required
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none"
                />
              </div>

              <button 
                type="submit" 
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                Create Account
              </button>
            </form>
          ) : (
            <form onSubmit={handleTenantRegisterSubmit} className="space-y-3 text-slate-300">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Company Legal Name</label>
                <input 
                  type="text" 
                  required
                  value={tenantRegisterForm.companyName}
                  onChange={(e) => setTenantRegisterForm({ ...tenantRegisterForm, companyName: e.target.value })}
                  placeholder="e.g. Scaw Axles Ltd"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Logo URL (Optional)</label>
                <input 
                  type="url" 
                  value={tenantRegisterForm.logo}
                  onChange={(e) => setTenantRegisterForm({ ...tenantRegisterForm, logo: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subscription Tier</label>
                <select
                  value={tenantRegisterForm.plan}
                  onChange={(e) => setTenantRegisterForm({ ...tenantRegisterForm, plan: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm"
                >
                  <option value="trial">10-Day Free Evaluation</option>
                  <option value="monthly">Monthly Enterprise Plan</option>
                  <option value="annual">Annual Dedicated Plan</option>
                </select>
              </div>

              <div className="h-px bg-slate-800 my-2" />
              <p className="text-[9px] text-blue-400 font-bold uppercase tracking-wider text-center">First Administrator Account</p>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Admin Full Name</label>
                <input 
                  type="text" 
                  required
                  value={tenantRegisterForm.adminName}
                  onChange={(e) => setTenantRegisterForm({ ...tenantRegisterForm, adminName: e.target.value })}
                  placeholder="e.g. Alec Mshengu"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Admin Email</label>
                <input 
                  type="email" 
                  required
                  value={tenantRegisterForm.adminEmail}
                  onChange={(e) => setTenantRegisterForm({ ...tenantRegisterForm, adminEmail: e.target.value })}
                  placeholder="alec@company.com"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Admin Password</label>
                <input 
                  type="password" 
                  required
                  value={tenantRegisterForm.adminPassword}
                  onChange={(e) => setTenantRegisterForm({ ...tenantRegisterForm, adminPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm focus:outline-none"
                />
              </div>

              <button 
                type="submit" 
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-lg mt-1"
              >
                Provision Workspace &amp; Account
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // 10-day trial limitation check
  const isTrialExpired = currentUser.role !== "admin" && currentUser.isTrialExpired && !currentUser.productKey;

  // Trial Expired Activation Gate Layout
  if (isTrialExpired) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
        <div className="max-w-md w-full mx-auto space-y-6 bg-slate-950 p-8 rounded-2xl border border-red-500/30 shadow-2xl">
          <div className="text-center">
            <div className="inline-flex items-center justify-center p-3 bg-red-900/30 text-red-400 rounded-xl mb-4 border border-red-500/20">
              <Lock className="w-8 h-8 animate-bounce" />
            </div>
            <h2 className="text-2xl font-black text-white font-display uppercase tracking-wider">10-Day Trial Expired</h2>
            <p className="mt-2 text-xs text-slate-400">
              Hello, {currentUser.name}. Your 10-day active trial evaluation clock has completed. To unlock your active production floor data, please enter a valid product key.
            </p>
          </div>

          {activationError && (
            <div className="p-3 bg-red-950/40 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              <span>{activationError}</span>
            </div>
          )}

          {activationSuccess && (
            <div className="p-3 bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-lg flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4" />
              <span>{activationSuccess}</span>
            </div>
          )}

          <form onSubmit={handleActivateSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Product License Activation Key</label>
              <input 
                type="text" 
                required
                value={activationKey}
                onChange={(e) => setActivationKey(e.target.value)}
                placeholder="e.g. FL-PERM-XXXX-XXXX"
                className="w-full px-3 py-2.5 bg-slate-900 border border-slate-800 text-white rounded-lg text-sm tracking-wider font-mono text-center focus:outline-none focus:border-red-500"
              />
              <p className="text-[9px] text-slate-500 text-center">
                Contact the Administrator (<span className="text-blue-400 font-mono">alecmshengu@outlook.com</span>) to request a SaaS key.
              </p>
            </div>

            <button 
              type="submit" 
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              Verify &amp; Unlock Instance
            </button>

            <button 
              type="button" 
              onClick={handleLogout}
              className="w-full py-2 text-slate-400 hover:text-white rounded-lg text-xs font-semibold transition-colors"
            >
              Log Out of Account
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Adapted lists for UI Components compatibility
  const adaptedUsers = users.map((u: any) => ({
    ...u,
    trialStartDate: u.trialStartDate ? new Date(u.trialStartDate).getTime() : Date.now(),
    isLifetime: u.role === "admin" || !!u.productKey,
    isLocked: u.status === "locked" || u.status === "disabled"
  }));

  const adaptedLicenses = licenseKeys.map((k: any) => ({
    id: k.id,
    key: k.key,
    assignedEmail: k.assignedToUser || "",
    durationDays: k.type === "permanent" ? 9999 : k.type === "annual" ? 365 : 30,
    activatedBy: k.assignedToUser || "",
    status: k.status === "active" ? "Active" : k.status === "suspended" ? "Suspended" : "Unused"
  }));

  const stagesList = masterConfig?.productionStages || [
    "Cutting", "Forging", "Heat Treatment", "Machining", "Painting", "Quality Inspection", "Dispatch"
  ];

  // Multi-Company filter calculations
  const filteredBlooms = blooms;
  const filteredRouteCards = routeCards;
  const filteredInventory = inventory;
  const filteredInspections = inspections;
  const filteredDispatchRecords = dispatchRecords;
  const filteredActivityLogs = activityLogs;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-800 font-sans print:bg-white print:text-black">
      
      {/* SIDEBAR NAVIGATION */}
      <div className="w-full md:w-64 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 border-r border-slate-800 print:hidden">
        <div>
          {/* Logo brand */}
          <div className="p-5 border-b border-slate-800 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-extrabold text-sm">
              FL
            </div>
            <div>
              <span className="font-black text-white text-sm uppercase tracking-wider font-display">Forgeline ERP</span>
              <span className="text-[10px] text-slate-400 block font-mono">v2.0 Manufacturing</span>
            </div>
          </div>

          {/* ACTIVE COMPANY SELECTION CONTAINER */}
          {isMultiCompanyMode && (
            <div className="p-3 mx-3 mt-3 bg-slate-950/40 rounded-xl border border-slate-800/80 space-y-1.5">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Building2 className="w-3 h-3 text-indigo-400" />
                Active Company Scope
              </span>
              <select
                value={activeTenantId}
                onChange={(e) => setActiveTenantId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 text-white rounded px-2 py-1 text-xs focus:outline-none font-semibold"
              >
                {availableCompanies.length === 0 ? (
                  <option value="comp-forgeline">Forgeline South Africa</option>
                ) : (
                  availableCompanies.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))
                )}
              </select>
            </div>
          )}

          {/* User profile capsule */}
          <div className="p-4 bg-slate-950/50 m-3 rounded-xl border border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-800 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
              {currentUser.name.slice(0, 2)}
            </div>
            <div className="overflow-hidden">
              <span className="text-xs font-bold text-white block truncate">{currentUser.name}</span>
              <span className="text-[9px] uppercase font-semibold text-blue-400 font-mono tracking-wide">{currentUser.role}</span>
              {currentUser.role !== "admin" && (
                <span className="text-[9px] text-amber-500 font-bold block mt-0.5">
                  Trial: {currentUser.trialDaysRemaining} Days left
                </span>
              )}
            </div>
          </div>

          {/* Nav Items */}
          <nav className="px-3 py-2 space-y-1">
            <button 
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "dashboard" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>ERP Dashboard</span>
            </button>

            <button 
              onClick={() => setActiveTab("blooms")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "blooms" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>Steel Bloom Stock</span>
            </button>

            <button 
              onClick={() => setActiveTab("route-cards")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "route-cards" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>Route Travelers</span>
            </button>

            <button 
              onClick={() => setActiveTab("inventory")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "inventory" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Package className="w-4 h-4 shrink-0" />
              <span>Consumables Store</span>
            </button>

            <button 
              onClick={() => setActiveTab("quality")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "quality" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Quality &amp; NCR</span>
            </button>

            <button 
              onClick={() => setActiveTab("traceability")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "traceability" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <SearchCode className="w-4 h-4 shrink-0" />
              <span>Genealogy Tracing</span>
            </button>

            <button 
              onClick={() => setActiveTab("dispatch")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "dispatch" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Truck className="w-4 h-4 shrink-0" />
              <span>Consignment Dispatch</span>
            </button>

            <button 
              onClick={() => setActiveTab("engineering")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "engineering" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Wrench className="w-4 h-4 shrink-0 text-slate-400" />
              <span>Engineering &amp; Assets</span>
            </button>

            <button 
              onClick={() => setActiveTab("move-material")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "move-material" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <ArrowRightLeft className="w-4 h-4 shrink-0 text-indigo-400" />
              <span>Move Material</span>
            </button>

            <button 
              onClick={() => setActiveTab("swasap-submissions")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "swasap-submissions" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <ClipboardCheck className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>Swasap Submissions</span>
            </button>

            <button 
              onClick={() => setActiveTab("sync-migration")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "sync-migration" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Cloud className="w-4 h-4 shrink-0 text-sky-400" />
              <span>Sync &amp; Migration</span>
            </button>

            <div className="h-px bg-slate-800 my-2" />

            <button 
              onClick={() => setActiveTab("pete")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all text-amber-400 bg-amber-500/5 border border-amber-500/10 ${
                activeTab === "pete" ? "bg-amber-500/20 text-white font-bold border-amber-500/30" : "hover:bg-slate-800/60"
              }`}
            >
              <Bot className="w-4 h-4 shrink-0 text-amber-500" />
              <span>Priority Pete™ AI</span>
            </button>

            {/* Admin Gates */}
            {currentUser.role === "admin" && (
              <>
                <div className="h-px bg-slate-800 my-2" />
                <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Admin Control</span>

                <button 
                  onClick={() => setActiveTab("saas-super")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === "saas-super" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
                  }`}
                >
                  <Server className="w-4 h-4 shrink-0 text-cyan-400" />
                  <span>SaaS Cloud Cluster</span>
                </button>

                <button 
                  onClick={() => setActiveTab("tenant-portal")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === "tenant-portal" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
                  }`}
                >
                  <Building2 className="w-4 h-4 shrink-0 text-indigo-400" />
                  <span>My Company Portal</span>
                </button>

                <button 
                  onClick={() => setActiveTab("admin-licenses")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === "admin-licenses" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
                  }`}
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>SaaS Keys Manager</span>
                </button>

                <button 
                  onClick={() => setActiveTab("admin-users")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === "admin-users" ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-800/60 hover:text-white"
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>Users Directory</span>
                </button>
              </>
            )}
          </nav>
        </div>

        {/* Logout */}
        <div className="p-3 border-t border-slate-800/80">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-red-950/25 hover:text-red-400 text-slate-400 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out Operator</span>
          </button>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <div className="flex-1 overflow-y-auto px-4 py-6 md:p-8 space-y-6 max-h-screen">
        
        {/* VIEW ROUTER */}
        {activeTab === "dashboard" && (
          <DashboardView 
            routeCards={filteredRouteCards}
            blooms={filteredBlooms}
            inventory={filteredInventory}
            logs={filteredActivityLogs}
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === "blooms" && (
          <div className="space-y-6">
            <BloomStockView 
              blooms={filteredBlooms}
              masterSuppliers={masterConfig?.suppliers || []}
              masterProducts={masterConfig?.productTypes || []}
              currentUser={currentUser}
              onReceiveBloom={handleReceiveBloom}
              onImportBloomsBulk={handleImportBloomsBulk}
            />
            <div className="flex justify-end pr-2">
              <button 
                onClick={() => handleExportToCSV("blooms")}
                className="flex items-center gap-1 px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded text-xs font-bold transition-all text-slate-700"
              >
                <FileText className="w-4 h-4" /> Export Raw Blooms CSV
              </button>
            </div>
          </div>
        )}

        {activeTab === "route-cards" && (
          <div className="space-y-6">
            <RouteCardsView 
              routeCards={filteredRouteCards}
              blooms={filteredBlooms}
              stages={stagesList}
              currentUser={currentUser}
              onCreateRouteCard={handleCreateRouteCard}
              onMoveStage={handleMoveStage}
              onCancelRouteCard={handleCancelRouteCard}
              onExportToCSV={handleExportToCSV}
            />
            {/* Quick Document Printing triggers */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                Certified Printable Document Traveler Cards
              </h2>
              <p className="text-xs text-slate-400">Generate fully original, high-resolution traveler sheets with signature boxes and audit checklist logs:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {filteredRouteCards.map(rc => (
                  <div key={rc.id} className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg flex items-center justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-900">RC {rc.routeCardNumber}</span>
                      <p className="text-[10px] text-slate-400 truncate max-w-[150px]">{rc.product}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button 
                        onClick={() => handlePrintDocument("route-card", rc.id)}
                        className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded text-[10px] font-bold transition-all"
                      >
                        Print Traveler
                      </button>
                      <button 
                        onClick={() => handlePrintDocument("quality-cert", rc.id)}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded text-[10px] font-bold transition-all"
                      >
                        Print CoC Cert
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "inventory" && (
          <div className="space-y-6">
            <InventoryView 
              inventory={filteredInventory}
              masterSuppliers={masterConfig?.suppliers || []}
              currentUser={currentUser}
              onAddItem={handleAddItem}
              onImportInventoryBulk={handleImportInventoryBulk}
            />
            <div className="flex justify-end pr-2">
              <button 
                onClick={() => handleExportToCSV("inventory")}
                className="flex items-center gap-1 px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded text-xs font-bold transition-all text-slate-700"
              >
                <FileText className="w-4 h-4" /> Export General Inventory CSV
              </button>
            </div>
          </div>
        )}

        {activeTab === "quality" && (
          <QualityView 
            inspections={filteredInspections}
            routeCards={filteredRouteCards}
            stages={stagesList}
            currentUser={currentUser}
            onAddInspection={handleAddInspection}
          />
        )}

        {activeTab === "traceability" && (
          <TraceabilityView 
            routeCards={filteredRouteCards}
            onFetchTraceability={handleFetchTraceability}
          />
        )}

        {activeTab === "dispatch" && (
          <DispatchView 
            dispatchRecords={filteredDispatchRecords}
            routeCards={filteredRouteCards}
            currentUser={currentUser}
            onDispatchAxles={handleDispatchAxles}
          />
        )}

        {activeTab === "engineering" && (
          <EnterpriseEngineeringView 
            blooms={filteredBlooms}
            routeCards={filteredRouteCards}
            inspections={filteredInspections}
            currentUser={currentUser}
            onAddLog={async (action, details) => {
              console.log("Logged:", action, details);
              fetchAllCollections();
            }}
          />
        )}

        {activeTab === "move-material" && (
          <MoveMaterialView 
            blooms={filteredBlooms}
            routeCards={filteredRouteCards}
            currentUser={currentUser}
            onAddLog={async (action, details) => {
              console.log("Logged Move:", action, details);
              fetchAllCollections();
            }}
            stagesList={stagesList}
            onRefreshAll={async () => {
              await fetchAllCollections();
            }}
          />
        )}

        {activeTab === "swasap-submissions" && (
          <SwasapSubmissionView 
            currentUser={currentUser}
            onAddLog={async (action, details) => {
              console.log("Logged Submission:", action, details);
              fetchAllCollections();
            }}
            onRefreshAll={async () => {
              await fetchAllCollections();
            }}
          />
        )}

        {activeTab === "sync-migration" && (
          <SystemSyncMigrationView 
            currentUser={currentUser}
            onAddLog={async (action, details) => {
              console.log("Logged Sync/Backup:", action, details);
              fetchAllCollections();
            }}
            onRefreshAll={async () => {
              await fetchAllCollections();
            }}
          />
        )}

        {activeTab === "pete" && (
          <PriorityPeteView 
            routeCards={filteredRouteCards}
            blooms={filteredBlooms}
            currentUser={currentUser}
            onSendChat={handleSendChat}
          />
        )}

        {activeTab === "admin-licenses" && currentUser.role === "admin" && (
          <LicenseManagerView 
            licenseKeys={adaptedLicenses}
            currentUser={currentUser}
            onGenerateKey={handleGenerateKey}
            onToggleLicense={handleToggleLicense}
          />
        )}

        {activeTab === "admin-users" && currentUser.role === "admin" && (
          <UserAccountsView 
            users={adaptedUsers}
            currentUser={currentUser}
            onAdminAction={handleAdminAction}
          />
        )}

        {activeTab === "saas-super" && currentUser.role === "admin" && (
          <SaaSSuperAdminView 
            currentUser={currentUser}
            onRefreshAll={fetchAllCollections}
          />
        )}

        {activeTab === "tenant-portal" && currentUser.role === "admin" && (
          <TenantPortalView 
            currentUser={currentUser}
            onRefreshAll={fetchAllCollections}
          />
        )}

      </div>

      {/* PRINT CERTIFICATE MODAL CONTAINER */}
      {printModal && printModal.isOpen && printModal.routeCard && (
        <PrintCertificateView 
          type={printModal.type}
          routeCard={printModal.routeCard}
          bloom={printModal.bloom}
          inspection={printModal.inspection}
          onClose={() => setPrintModal(null)}
        />
      )}

    </div>
  );
}
