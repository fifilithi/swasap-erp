import React, { useState, useEffect } from "react";
import { 
  Cloud, CloudOff, RefreshCw, UploadCloud, DownloadCloud, Database, 
  CheckCircle, AlertCircle, HelpCircle, HardDrive, ShieldAlert, Sparkles, Terminal
} from "lucide-react";

interface SystemSyncMigrationViewProps {
  currentUser: any;
  onAddLog: (action: string, details: string) => Promise<void>;
  onRefreshAll: () => Promise<void>;
}

export function SystemSyncMigrationView({ 
  currentUser, 
  onAddLog, 
  onRefreshAll 
}: SystemSyncMigrationViewProps) {
  // Sync Status
  const [isOnline, setIsOnline] = useState(true);
  const [syncStatus, setSyncStatus] = useState<any>(null);
  const [syncLogs, setSyncLogs] = useState<string[]>([
    "System sync client initialized.",
    "Central Cloud Sync Daemon started successfully on background worker thread."
  ]);
  const [syncing, setSyncing] = useState(false);

  // Backup & Import
  const [uploadLoading, setUploadLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [importSuccessMsg, setImportSuccessMsg] = useState("");
  const [importErrorMsg, setImportErrorMsg] = useState("");

  const fetchSyncStatus = async () => {
    try {
      const res = await fetch("/api/sync/status");
      const data = await res.json();
      if (res.ok) {
        setSyncStatus(data);
      }
    } catch (err) {
      console.error("Error loading sync status:", err);
    }
  };

  useEffect(() => {
    fetchSyncStatus();
    // Poll sync status every 15 seconds to simulate central database polling
    const timer = setInterval(() => {
      if (isOnline) {
        fetchSyncStatus();
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [isOnline]);

  const addSyncLog = (msg: string) => {
    setSyncLogs(prev => [
      `[${new Date().toLocaleTimeString()}] ${msg}`,
      ...prev.slice(0, 49) // Keep last 50 lines of telemetry
    ]);
  };

  // Simulate cloud synchronization
  const handleTriggerSync = async () => {
    if (!isOnline) {
      addSyncLog("ERROR: Cannot trigger cloud sync. Client is currently in OFFLINE mode.");
      return;
    }

    setSyncing(true);
    addSyncLog("Synchronizing local buffers with Swasap Cloud Database...");
    
    // Check if we have any mock offline-queued changes to push
    const offlineQueue = localStorage.getItem("swasap_offline_queue");
    const parsedQueue = offlineQueue ? JSON.parse(offlineQueue) : [];

    try {
      const res = await fetch("/api/sync/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offlineQueue: parsedQueue })
      });
      const data = await res.json();
      
      if (res.ok) {
        addSyncLog(`Sync succeeded! Merged ${data.mergedCount} items. ${data.message}`);
        localStorage.removeItem("swasap_offline_queue");
        await fetchSyncStatus();
        await onRefreshAll();
      } else {
        addSyncLog(`Sync error: ${data.error || "Unknown server response."}`);
      }
    } catch (err) {
      addSyncLog("Network failure during cloud synchronization handshake.");
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleOnlineStatus = () => {
    const nextState = !isOnline;
    setIsOnline(nextState);
    if (nextState) {
      addSyncLog("Client reconnected to central Swasap Cloud network. Ready for sync.");
    } else {
      addSyncLog("WARNING: Client entered OFFLINE mode. Future movements & submissions will be queued locally.");
    }
  };

  // Export full system package
  const handleExportSystemPackage = () => {
    window.location.href = "/api/system/export-migration";
    addSyncLog("Successfully exported secure full-system ERP database migration backup package.");
  };

  // Drag & Drop File Handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileImport(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileImport(e.target.files[0]);
    }
  };

  const handleFileImport = async (file: File) => {
    setUploadLoading(true);
    setImportSuccessMsg("");
    setImportErrorMsg("");
    addSyncLog(`Analyzing uploaded backup file: ${file.name}...`);

    try {
      const text = await file.text();
      const backupData = JSON.parse(text);

      if (!backupData || !backupData.database) {
        throw new Error("Invalid schema structure. The file must contain the root database object.");
      }

      const res = await fetch("/api/system/import-migration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          backupData,
          actorName: currentUser.name
        })
      });
      const data = await res.json();

      if (res.ok) {
        setImportSuccessMsg(data.message || "Database restored successfully!");
        addSyncLog("SUCCESS: Full system database restored and reloaded.");
        await onRefreshAll();
        await fetchSyncStatus();
      } else {
        throw new Error(data.error || "Server failed to process import.");
      }
    } catch (err: any) {
      setImportErrorMsg(err.message || "Failed to parse and import backup package JSON file.");
      addSyncLog(`IMPORT ERROR: ${err.message || "Parsing failed."}`);
    } finally {
      setUploadLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display flex items-center gap-2">
            <Cloud className="w-6.5 h-6.5 text-blue-600" />
            System Synchronization &amp; Migration
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">Control cloud state, monitor local database buffers, and transfer complete backups between regional computers.</p>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* LEFT COLUMN: Cloud Synchronization Engine */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Database className="w-4.5 h-4.5 text-blue-600" />
                Swasap Central Cloud Core
              </h2>

              <button
                onClick={handleToggleOnlineStatus}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5 transition-all border cursor-pointer ${
                  isOnline 
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100" 
                    : "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                }`}
              >
                {isOnline ? (
                  <>
                    <Cloud className="w-3.5 h-3.5" />
                    ONLINE (Simulated)
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3.5 h-3.5" />
                    OFFLINE (Simulated)
                  </>
                )}
              </button>
            </div>

            {/* Cloud parameters card */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 flex flex-col justify-between gap-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Central Sync Status</span>
                  <span className={`inline-flex items-center gap-1.5 font-bold ${isOnline ? "text-emerald-600" : "text-amber-600"} mt-1`}>
                    <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
                    {isOnline ? "Connected & Synchronized" : "Local-First Buffering Mode"}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Last Server Handshake</span>
                  <span className="text-slate-700 block mt-1 font-mono">
                    {syncStatus?.lastSyncedAt ? new Date(syncStatus.lastSyncedAt).toLocaleTimeString() : "Pending sync..."}
                  </span>
                </div>
              </div>

              {syncStatus?.cloudRecords && (
                <div className="pt-3 border-t border-slate-200/60 grid grid-cols-3 gap-2 text-center text-[10px]">
                  <div className="bg-white p-2 rounded border border-slate-200">
                    <span className="text-slate-400 font-bold block">Cloud Routes</span>
                    <span className="text-slate-800 font-black font-mono text-sm">{syncStatus.cloudRecords.routeCards}</span>
                  </div>
                  <div className="bg-white p-2 rounded border border-slate-200">
                    <span className="text-slate-400 font-bold block">Cloud Blooms</span>
                    <span className="text-slate-800 font-black font-mono text-sm">{syncStatus.cloudRecords.blooms}</span>
                  </div>
                  <div className="bg-white p-2 rounded border border-slate-200">
                    <span className="text-slate-400 font-bold block">Cloud Submissions</span>
                    <span className="text-slate-800 font-black font-mono text-sm">{syncStatus.cloudRecords.submissions}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Sync telemetry log terminal */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Terminal className="w-3.5 h-3.5 text-slate-500" />
                Live Synchronization Telemetry Terminal
              </label>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 h-44 overflow-y-auto font-mono text-[10px] text-emerald-400 space-y-1 scrollbar-thin">
                {syncLogs.map((log, i) => (
                  <p key={i} className="leading-relaxed break-all">
                    {log}
                  </p>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleTriggerSync}
            disabled={syncing || !isOnline}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer mt-4"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Merging Cloud Records..." : "Trigger Manual Database Sync & Merge"}
          </button>
        </div>

        {/* RIGHT COLUMN: Full ERP Backup & Migration (Export / Import) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <HardDrive className="w-4.5 h-4.5 text-indigo-600" />
                System Migration Package
              </h2>
              <p className="text-slate-400 text-[10px] mt-0.5">Backup complete relational database structures to transfer instantly to another Forgeline ERP terminal.</p>
            </div>

            {/* Info box */}
            <div className="p-3.5 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-800 flex items-start gap-2 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-indigo-900">Encrypted Backup Encryption &amp; Security</span>
                <span>The generated backup JSON package fully consolidates localized tables, operator logins, cryptographic password hashes, and active metallurgy travelers securely.</span>
              </div>
            </div>

            {/* Notification messages */}
            {importSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg flex items-start gap-1.5">
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{importSuccessMsg}</span>
              </div>
            )}

            {importErrorMsg && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-700 text-xs font-semibold rounded-lg flex items-start gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{importErrorMsg}</span>
              </div>
            )}

            {/* Drag and Drop Box */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Import Backup / Migration File</label>
              
              <div 
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-all flex flex-col items-center justify-center gap-2.5 ${
                  dragActive 
                    ? "border-blue-500 bg-blue-50/20" 
                    : "border-slate-200 hover:border-slate-300 bg-slate-50/40"
                }`}
              >
                <UploadCloud className="w-8 h-8 text-slate-400" />
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-700 block">Drag &amp; Drop Backup JSON</span>
                  <span className="text-[10px] text-slate-400 block">Or click to select a file manually</span>
                </div>
                
                <input 
                  type="file" 
                  id="backup-upload" 
                  accept=".json"
                  onChange={handleFileInputChange}
                  className="hidden" 
                />
                <button
                  type="button"
                  onClick={() => document.getElementById("backup-upload")?.click()}
                  className="px-3.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded text-[10px] font-bold transition-all shadow-sm cursor-pointer"
                >
                  Choose File
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={handleExportSystemPackage}
            className="w-full py-2.5 bg-indigo-650/10 hover:bg-indigo-600 hover:text-white border border-indigo-200 text-indigo-700 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-4"
          >
            <DownloadCloud className="w-4 h-4" />
            Download Complete Migration Package (.json)
          </button>
        </div>

      </div>
    </div>
  );
}
