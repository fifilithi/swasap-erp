import React, { useState, useEffect } from "react";
import { 
  GitCommit, ArrowRightLeft, CheckSquare, Square, RefreshCcw, 
  HelpCircle, CheckCircle, FileSpreadsheet, FileText, AlertCircle, Plus, Sparkles, User, Settings
} from "lucide-react";

interface MoveMaterialViewProps {
  blooms: any[];
  routeCards: any[];
  currentUser: any;
  onAddLog: (action: string, details: string) => Promise<void>;
  stagesList: string[];
  onRefreshAll: () => Promise<void>;
}

export function MoveMaterialView({ 
  blooms, 
  routeCards, 
  currentUser, 
  onAddLog, 
  stagesList,
  onRefreshAll 
}: MoveMaterialViewProps) {
  const [itemType, setItemType] = useState<"bloom" | "billet" | "route_card">("route_card");
  const [billets, setBillets] = useState<any[]>([]);
  const [movementsHistory, setMovementsHistory] = useState<any[]>([]);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [newStage, setNewStage] = useState("");
  const [machine, setMachine] = useState("");
  const [comments, setComments] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch Billets and Movements on mount or refresh
  const fetchData = async () => {
    try {
      const [billetsRes, movementsRes] = await Promise.all([
        fetch("/api/billets").then(r => r.json()),
        fetch("/api/movements").then(r => r.json())
      ]);
      setBillets(billetsRes);
      setMovementsHistory(movementsRes);
    } catch (err) {
      console.error("Error fetching movements & billets:", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [blooms, routeCards]);

  const handleSelectToggle = (id: string) => {
    setSelectedItemIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (itemsToSelect: any[]) => {
    const itemIds = itemsToSelect.map(i => i.id);
    const allSelected = itemIds.every(id => selectedItemIds.includes(id));
    if (allSelected) {
      setSelectedItemIds(prev => prev.filter(id => !itemIds.includes(id)));
    } else {
      setSelectedItemIds(prev => Array.from(new Set([...prev, ...itemIds])));
    }
  };

  const handleMoveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItemIds.length === 0) {
      setErrorMsg("Please select at least one item to move.");
      return;
    }
    if (!newStage) {
      setErrorMsg("Please select the target production stage.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch("/api/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemIds: selectedItemIds,
          itemType,
          newStage,
          machine,
          comments,
          user: currentUser.name
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to process material movement.");
      }

      setSuccessMsg(`Successfully executed movement of ${selectedItemIds.length} materials to stage: "${newStage}"!`);
      setSelectedItemIds([]);
      setComments("");
      await onRefreshAll();
      await fetchData();
    } catch (err: any) {
      setErrorMsg(err.message || "Movement process failed.");
    } finally {
      setLoading(false);
    }
  };

  // Simulated Document Exports
  const handleExportDoc = async (type: string, id: string, format: "pdf" | "excel") => {
    try {
      const res = await fetch("/api/export-docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docType: type, docId: id, format })
      });
      const data = await res.json();
      if (res.ok) {
        const linkSource = `data:${data.mimeType};base64,${data.content}`;
        const downloadLink = document.createElement("a");
        downloadLink.href = linkSource;
        downloadLink.download = data.fileName;
        downloadLink.click();
        alert(`Document downloaded: ${data.fileName}`);
      }
    } catch (err) {
      alert("Export failed.");
    }
  };

  // Filter items based on searchQuery
  const getFilteredItems = () => {
    if (itemType === "bloom") {
      return blooms.filter(b => 
        (b.bloomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.castNumber.toLowerCase().includes(searchQuery.toLowerCase())) &&
        b.status !== "Fully Consumed"
      );
    } else if (itemType === "billet") {
      return billets.filter(b => 
        (b.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.cast.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    } else {
      return routeCards.filter(r => 
        (r.routeCardNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.product.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.customer.toLowerCase().includes(searchQuery.toLowerCase())) &&
        r.status !== "Completed" && r.status !== "Cancelled"
      );
    }
  };

  const filteredItems = getFilteredItems();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display flex items-center gap-2">
            <ArrowRightLeft className="w-6 h-6 text-indigo-600" />
            Move Material Pipeline
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">Move blooms, billets, and route axle components sequentially or back for necessary rework.</p>
        </div>
      </div>

      {/* Selector and Main Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: Items selection list */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-sm flex flex-col overflow-hidden">
          {/* Tabs for itemType */}
          <div className="flex border-b border-slate-100 bg-slate-50/50">
            <button
              onClick={() => { setItemType("route_card"); setSelectedItemIds([]); }}
              className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider text-center border-b-2 transition-all ${
                itemType === "route_card" 
                  ? "border-indigo-600 text-indigo-700 bg-white" 
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              Route Travelers (Axles)
            </button>
            <button
              onClick={() => { setItemType("billet"); setSelectedItemIds([]); }}
              className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider text-center border-b-2 transition-all ${
                itemType === "billet" 
                  ? "border-indigo-600 text-indigo-700 bg-white" 
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              Cut Billets
            </button>
            <button
              onClick={() => { setItemType("bloom"); setSelectedItemIds([]); }}
              className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider text-center border-b-2 transition-all ${
                itemType === "bloom" 
                  ? "border-indigo-600 text-indigo-700 bg-white" 
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              Steel Bloom Stocks
            </button>
          </div>

          <div className="p-4 border-b border-slate-100 bg-slate-50/40 flex items-center justify-between gap-2">
            <input
              type="text"
              placeholder={`Search ${itemType === "bloom" ? "blooms by number or cast" : itemType === "billet" ? "billets by serial" : "axles by client or card"}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold flex-1 max-w-sm focus:outline-none focus:border-indigo-500"
            />
            {filteredItems.length > 0 && (
              <button
                onClick={() => handleSelectAll(filteredItems)}
                className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
              >
                {filteredItems.every(i => selectedItemIds.includes(i.id)) ? "Deselect All" : "Select All Visible"}
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 max-h-[350px] overflow-y-auto">
            {filteredItems.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs italic">
                No active {itemType}s found matching filters.
              </div>
            ) : (
              filteredItems.map(item => {
                const isSelected = selectedItemIds.includes(item.id);
                return (
                  <div 
                    key={item.id}
                    onClick={() => handleSelectToggle(item.id)}
                    className={`p-3.5 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer ${
                      isSelected ? "bg-indigo-50/40 border-l-4 border-indigo-500" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div>
                        {isSelected ? (
                          <CheckSquare className="w-4.5 h-4.5 text-indigo-600 shrink-0" />
                        ) : (
                          <Square className="w-4.5 h-4.5 text-slate-300 shrink-0" />
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <span className="font-mono font-black text-xs text-slate-800">
                          {itemType === "bloom" ? item.bloomNumber : itemType === "billet" ? item.code : `RC-${item.routeCardNumber}`}
                        </span>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400">
                          <span>Cast: <span className="font-semibold text-slate-600 font-mono">{itemType === "bloom" ? item.castNumber : itemType === "billet" ? item.cast : item.castNumber || "C240015"}</span></span>
                          {itemType === "route_card" && <span>• Client: <span className="font-semibold text-slate-600">{item.customer}</span></span>}
                          {itemType === "bloom" && <span>• Qty: <span className="font-semibold text-indigo-600">{item.availableQuantity} in stock</span></span>}
                        </div>
                      </div>
                    </div>

                    <div className="text-right space-y-1">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[9px] font-bold rounded-full font-mono uppercase">
                        {itemType === "bloom" ? (item.currentStage || "4. Raw Material Storage") : itemType === "billet" ? (item.currentStage || "7. Billet Identification") : item.currentStage}
                      </span>
                      {itemType === "route_card" && (
                        <p className="text-[9px] text-indigo-600 font-semibold">{item.product}</p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="p-3 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400 font-medium">
            Selected: <span className="font-bold text-indigo-600 font-mono">{selectedItemIds.length}</span> items for movement execution.
          </div>
        </div>

        {/* RIGHT COLUMN: Target configuration and comments */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <Settings className="w-4 h-4 text-slate-400" />
            Movement Details
          </h2>

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg flex items-start gap-1.5">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-100 text-red-700 text-xs font-semibold rounded-lg flex items-start gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleMoveMaterial} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Target Production Stage *</label>
              <select
                required
                value={newStage}
                onChange={(e) => setNewStage(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:border-indigo-500"
              >
                <option value="">-- Choose Target Production Stage --</option>
                {stagesList.map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <p className="text-[9px] text-slate-400 italic">You can select previous stages for rework allocation.</p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Operating Machine / Workstation</label>
              <input
                type="text"
                placeholder="e.g. Banyard Induction Furnace, Lathe C"
                value={machine}
                onChange={(e) => setMachine(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quality / Stage Movement Comments</label>
              <textarea
                placeholder="Details of metallurgy logs, dimensions or reasons if moving back for rework..."
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading || selectedItemIds.length === 0}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              {loading ? "Recording Movements..." : `Execute Move (${selectedItemIds.length} Items)`}
            </button>
          </form>
        </div>
      </div>

      {/* Movements History Ledger */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-800 font-display">Permanent Material Movements Ledger</h2>
            <p className="text-slate-400 text-[10px]">Real-time traceability audit trail logging every metallurgy stage transition.</p>
          </div>
          <button
            onClick={() => handleExportDoc("Material Movements Ledger", "all", "excel")}
            className="px-3 py-1.5 bg-indigo-550/5 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/50 rounded-lg text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Download Excel Ledger
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-slate-100">
            <thead className="bg-slate-50 text-slate-500 text-[9px] uppercase tracking-wider font-bold">
              <tr>
                <th className="p-3">Movement No</th>
                <th className="p-3">Timestamp</th>
                <th className="p-3">Material Serial</th>
                <th className="p-3">Type</th>
                <th className="p-3">Route Journey</th>
                <th className="p-3">Workstation</th>
                <th className="p-3">Operator</th>
                <th className="p-3">Comments</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
              {movementsHistory.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-6 text-center text-slate-400 text-xs italic">
                    No metallurgy material movements recorded in this shift ledger yet.
                  </td>
                </tr>
              ) : (
                movementsHistory.map(m => (
                  <tr key={m.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-mono font-black text-indigo-600 text-[10px]">{m.movementNumber}</td>
                    <td className="p-3 font-mono text-[10px] text-slate-400">{new Date(m.dateTime).toLocaleString()}</td>
                    <td className="p-3 font-mono font-bold text-slate-800">{m.itemCode}</td>
                    <td className="p-3">
                      <span className="px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md bg-slate-100 text-slate-500 font-mono">
                        {m.itemType}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5 text-[10px]">
                        <span className="text-slate-400 line-through truncate max-w-[80px]">{m.previousStage}</span>
                        <ArrowRightLeft className="w-3 h-3 text-indigo-400 shrink-0" />
                        <span className="text-emerald-600 font-bold font-mono bg-emerald-50 px-1 py-0.5 rounded">{m.newStage}</span>
                      </div>
                    </td>
                    <td className="p-3 text-[10px]">{m.machine}</td>
                    <td className="p-3 flex items-center gap-1.5 text-[10px] text-slate-600">
                      <User className="w-3 h-3 text-slate-400" />
                      {m.user}
                    </td>
                    <td className="p-3 text-slate-400 font-medium text-[10px] max-w-[150px] truncate" title={m.comments}>
                      {m.comments || "—"}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex gap-1.5 justify-end">
                        <button
                          onClick={() => handleExportDoc("Material Movement Traveler", m.movementNumber, "pdf")}
                          className="px-2 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 rounded text-[9px] font-bold flex items-center gap-1 transition-all"
                          title="Print / Save PDF"
                        >
                          <FileText className="w-3 h-3" /> PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
