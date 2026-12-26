import React, { useState } from "react";
import { 
  Plus, Search, ChevronRight, AlertCircle, ArrowUpRight, Ban, CheckCircle, 
  Trash2, X, Play, SlidersHorizontal, ArrowRight, User, Settings, Layers 
} from "lucide-react";
import { RouteCard, BloomStock } from "../types";

interface RouteCardsViewProps {
  routeCards: RouteCard[];
  blooms: BloomStock[];
  stages: string[];
  currentUser: any;
  onCreateRouteCard: (data: any) => Promise<any>;
  onMoveStage: (data: any) => Promise<any>;
  onCancelRouteCard: (id: string) => Promise<any>;
  onExportToCSV: (tab: string) => void;
}

export function RouteCardsView({ 
  routeCards, blooms, stages, currentUser, onCreateRouteCard, onMoveStage, onCancelRouteCard, onExportToCSV 
}: RouteCardsViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [stageFilter, setStageFilter] = useState("All");
  const [productFilter, setProductFilter] = useState("All");

  // Create route card form modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newRc, setNewRc] = useState({
    product: "",
    customer: "",
    quantity: 1,
    materialId: "",
    priority: "Normal" as const,
    targetDate: "",
    operator: ""
  });

  // Move stage form modal
  const [isMoveOpen, setIsMoveOpen] = useState(false);
  const [activeRc, setActiveRc] = useState<RouteCard | null>(null);
  const [moveData, setMoveData] = useState({
    operator: "",
    machine: "",
    nextStage: "",
    quantityCompleted: 0,
    rejectQuantity: 0,
    rejectReason: "",
    comments: "",
    finished: false
  });

  const [formError, setFormError] = useState("");

  // Filter route cards
  const filteredRc = routeCards.filter(rc => {
    const searchString = `${rc.routeCardNumber} ${rc.jobNumber} ${rc.productionOrderNumber} ${rc.product} ${rc.customer} ${rc.operator}`.toLowerCase();
    const matchesSearch = searchString.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "All" || rc.status === statusFilter;
    const matchesStage = stageFilter === "All" || rc.currentStage === stageFilter;
    const matchesProduct = productFilter === "All" || rc.product === productFilter;
    return matchesSearch && matchesStatus && matchesStage && matchesProduct;
  });

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    
    if (!newRc.product || !newRc.customer || !newRc.materialId) {
      setFormError("All required fields must be completed.");
      return;
    }

    const selectedBloom = blooms.find(b => b.id === newRc.materialId);
    if (!selectedBloom) {
      setFormError("Selected Raw Bloom Material not found.");
      return;
    }

    if (selectedBloom.availableQuantity < newRc.quantity) {
      setFormError(`Insufficient stock! Selected Bloom only has ${selectedBloom.availableQuantity} available, but you requested ${newRc.quantity} units.`);
      return;
    }

    try {
      await onCreateRouteCard({
        ...newRc,
        enteredBy: currentUser.name
      });
      setIsCreateOpen(false);
      // reset
      setNewRc({
        product: "",
        customer: "",
        quantity: 1,
        materialId: "",
        priority: "Normal",
        targetDate: "",
        operator: ""
      });
    } catch (err: any) {
      setFormError(err.message || "Failed to generate route card.");
    }
  };

  const handleMoveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!activeRc) return;

    if (moveData.quantityCompleted + moveData.rejectQuantity > activeRc.quantity) {
      setFormError(`Sum of completed (${moveData.quantityCompleted}) and rejected units (${moveData.rejectQuantity}) cannot exceed total route card capacity (${activeRc.quantity}).`);
      return;
    }

    try {
      await onMoveStage({
        routeCardId: activeRc.id,
        operator: moveData.operator || currentUser.name,
        machine: moveData.machine,
        nextStage: moveData.nextStage,
        quantityCompleted: moveData.quantityCompleted,
        rejectQuantity: moveData.rejectQuantity,
        rejectReason: moveData.rejectReason,
        comments: moveData.comments,
        finished: moveData.finished,
        actorRole: currentUser.role
      });
      setIsMoveOpen(false);
    } catch (err: any) {
      setFormError(err.message || "Error performing movement.");
    }
  };

  const handleOpenMove = (rc: RouteCard) => {
    setActiveRc(rc);
    const currentIndex = stages.indexOf(rc.currentStage);
    const calculatedNextStage = stages[currentIndex + 1] || "Dispatch Ready";
    
    setMoveData({
      operator: rc.operator !== "Not Assigned" ? rc.operator : currentUser.name,
      machine: "",
      nextStage: calculatedNextStage,
      quantityCompleted: rc.quantity,
      rejectQuantity: 0,
      rejectReason: "",
      comments: "",
      finished: calculatedNextStage === "Dispatch Ready"
    });
    setIsMoveOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top action block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 font-display">Route Card Management</h1>
          <p className="text-slate-500 text-xs mt-0.5">Production orders, bill of materials, stage tracking &amp; cast genealogy.</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button 
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Route Card
          </button>
          <button 
            onClick={() => onExportToCSV("routeCards")}
            className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
          >
            Export Sheet
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Search */}
        <div className="space-y-1">
          <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Global Search</label>
          <div className="relative">
            <input 
              type="text"
              placeholder="Search Route Card, Job..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all font-mono"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>
        </div>

        {/* Status */}
        <div className="space-y-1">
          <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Filter Status</label>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
          >
            <option value="All">All Statuses</option>
            <option value="Planned">Planned</option>
            <option value="In Progress">In Progress</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {/* Stage */}
        <div className="space-y-1">
          <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Filter Stage</label>
          <select 
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
          >
            <option value="All">All Stages</option>
            {stages.map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        {/* Product Type */}
        <div className="space-y-1">
          <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Product Spec</label>
          <select 
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
          >
            <option value="All">All Specifications</option>
            {Array.from(new Set(routeCards.map(r => r.product))).map(prod => (
              <option key={prod} value={prod}>{prod}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-[11px] uppercase tracking-wider font-semibold border-b border-slate-200">
                <th className="px-5 py-3">Route Card</th>
                <th className="px-5 py-3">Product Type / Job</th>
                <th className="px-5 py-3">BOM Allocation</th>
                <th className="px-5 py-3">Stage</th>
                <th className="px-5 py-3">Progress</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Operator</th>
                <th className="px-5 py-3">Due Date</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredRc.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-8 text-center text-slate-400">
                    No route cards found matching your selected parameters.
                  </td>
                </tr>
              ) : (
                filteredRc.map(rc => {
                  const linkedBloom = blooms.find(b => b.id === rc.materialId);
                  
                  return (
                    <tr key={rc.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* RC ID */}
                      <td className="px-5 py-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {rc.routeCardNumber}
                      </td>

                      {/* Product Spec */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{rc.product}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{rc.jobNumber}</div>
                      </td>

                      {/* Cast Heat */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        {linkedBloom ? (
                          <div className="space-y-0.5">
                            <div className="font-mono text-[10px] text-slate-500">Bloom: {linkedBloom.bloomNumber}</div>
                            <div className="font-mono text-[10px] text-slate-500">Cast: {linkedBloom.castNumber}</div>
                            <div className="font-mono text-[10px] text-slate-500">Heat: {linkedBloom.heatNumber}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No Steel Stock Linked</span>
                        )}
                      </td>

                      {/* Current Stage Badge */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                          rc.currentStage === "Dispatch Ready" 
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-blue-50 text-blue-700 border border-blue-200"
                        }`}>
                          {rc.currentStage}
                        </span>
                      </td>

                      {/* Progress Dot Units */}
                      <td className="px-5 py-4 whitespace-nowrap min-w-[120px]">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-mono text-slate-500 font-bold">
                            {rc.progressUnits} / {rc.quantity} axles
                          </span>
                          <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-600 transition-all" 
                              style={{ width: `${Math.min(100, (rc.progressUnits / rc.quantity) * 100)}%` }}
                            ></div>
                          </div>
                          {rc.rejectsCount > 0 && (
                            <span className="text-[9px] text-red-500 font-semibold font-mono">
                              ({rc.rejectsCount} rejected)
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rc.status === "Completed" 
                            ? "bg-emerald-100 text-emerald-800"
                            : rc.status === "Cancelled"
                            ? "bg-red-100 text-red-800"
                            : rc.status === "On Hold"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-blue-100 text-blue-800"
                        }`}>
                          {rc.status}
                        </span>
                      </td>

                      {/* Assigned operator */}
                      <td className="px-5 py-4 text-slate-700 font-medium whitespace-nowrap">
                        {rc.operator}
                      </td>

                      {/* Due date */}
                      <td className="px-5 py-4 text-slate-500 font-mono whitespace-nowrap">
                        {rc.targetDate}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="flex justify-end gap-1.5">
                          {rc.status !== "Completed" && rc.status !== "Cancelled" && (
                            <button 
                              onClick={() => handleOpenMove(rc)}
                              title="Move Material to next operation level"
                              className="p-1 px-2.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded text-[11px] font-semibold flex items-center gap-0.5 transition-colors border border-blue-200"
                            >
                              <Play className="w-3 h-3" /> Move
                            </button>
                          )}
                          {currentUser.role === "admin" && rc.status !== "Cancelled" && rc.status !== "Completed" && (
                            <button 
                              onClick={() => {
                                if (window.confirm(`Are you absolutely sure you want to CANCEL Route Card ${rc.routeCardNumber}? This action will reverse allocated bloom stocks.`)) {
                                  onCancelRouteCard(rc.id);
                                }
                              }}
                              title="Cancel route card and restore bloom stock"
                              className="p-1 px-2.5 bg-red-50 text-red-600 hover:bg-red-100 rounded text-[11px] font-semibold flex items-center gap-0.5 transition-colors border border-red-200"
                            >
                              <Ban className="w-3 h-3" /> Revert
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: NEW ROUTE CARD */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-xl overflow-hidden border border-slate-200 animate-fade-in">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-semibold font-display text-slate-900 flex items-center gap-1.5">
                <Layers className="w-5 h-5 text-blue-600" />
                Generate Production Route Card
              </h2>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-700 rounded-lg text-xs font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Product spec */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Product Specification *</label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. Train Axle 448-13-829"
                    value={newRc.product}
                    onChange={(e) => setNewRc({...newRc, product: e.target.value})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                  />
                </div>

                {/* Customer */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Customer Name *</label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. Transnet Freight Rail"
                    value={newRc.customer}
                    onChange={(e) => setNewRc({...newRc, customer: e.target.value})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              {/* Raw material selection showing available stock */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Link Raw Bloom Steel (Durable Stock Allocation) *</label>
                <select 
                  required
                  value={newRc.materialId}
                  onChange={(e) => setNewRc({...newRc, materialId: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all font-mono"
                >
                  <option value="">-- Choose Bloom Number (Available Pcs) --</option>
                  {blooms.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.bloomNumber} (Cast: {b.castNumber}) - {b.availableQuantity} in stock
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400">Allocating blooms automatically decreases Raw Material Available Stock.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Quantity */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Order Quantity (Axles/Blooms) *</label>
                  <input 
                    type="number"
                    required
                    min={1}
                    value={newRc.quantity}
                    onChange={(e) => setNewRc({...newRc, quantity: parseInt(e.target.value) || 1})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all font-mono"
                  />
                </div>

                {/* Priority */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Scheduling Priority</label>
                  <select 
                    value={newRc.priority}
                    onChange={(e) => setNewRc({...newRc, priority: e.target.value as any})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                  >
                    <option value="Low">Low</option>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Target Date */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Target Delivery Date</label>
                  <input 
                    type="date"
                    value={newRc.targetDate}
                    onChange={(e) => setNewRc({...newRc, targetDate: e.target.value})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all font-mono"
                  />
                </div>

                {/* Initial Operator */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Assigned Operator</label>
                  <input 
                    type="text"
                    placeholder="e.g. Lucas Nkosi"
                    value={newRc.operator}
                    onChange={(e) => setNewRc({...newRc, operator: e.target.value})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  Generate Route Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MOVE AXLES STAGE */}
      {isMoveOpen && activeRc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-xl overflow-hidden border border-slate-200 animate-fade-in">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-semibold font-display text-slate-900 flex items-center gap-1.5">
                <Play className="w-5 h-5 text-blue-600" />
                Move Route Card: {activeRc.routeCardNumber}
              </h2>
              <button onClick={() => setIsMoveOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleMoveSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-700 rounded-lg text-xs font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="bg-slate-50 p-3 rounded-lg text-xs border border-slate-100 space-y-1 font-mono">
                <div><span className="font-semibold">Current Stage:</span> {activeRc.currentStage}</div>
                <div><span className="font-semibold">Total Quantity:</span> {activeRc.quantity} units</div>
                <div><span className="font-semibold">Prior Rejects:</span> {activeRc.rejectsCount} units</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Operator */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Operation Operator *</label>
                  <input 
                    type="text"
                    required
                    value={moveData.operator}
                    onChange={(e) => setMoveData({...moveData, operator: e.target.value})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                  />
                </div>

                {/* Machine */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Machine / Work Station</label>
                  <input 
                    type="text"
                    placeholder="e.g. Morando Lathe 2"
                    value={moveData.machine}
                    onChange={(e) => setMoveData({...moveData, machine: e.target.value})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              {/* Move Destination selection */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Move Destination *</label>
                {currentUser.role === "admin" ? (
                  <select 
                    value={moveData.nextStage}
                    onChange={(e) => setMoveData({
                      ...moveData, 
                      nextStage: e.target.value,
                      finished: e.target.value === "Dispatch Ready"
                    })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                  >
                    {stages.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                    <option value="Dispatch Ready">Dispatch Ready (Finished Goods)</option>
                  </select>
                ) : (
                  <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-lg font-mono text-xs font-bold text-slate-700 flex items-center gap-2">
                    <span>{activeRc.currentStage}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span className="text-blue-600">{moveData.nextStage}</span>
                  </div>
                )}
                <p className="text-[9px] text-slate-400 mt-0.5">Note: Administrators have permissions to re-route axles to any stages.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Completed Units */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Pass / Completed Axles *</label>
                  <input 
                    type="number"
                    required
                    min={0}
                    value={moveData.quantityCompleted}
                    onChange={(e) => setMoveData({...moveData, quantityCompleted: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all font-mono"
                  />
                </div>

                {/* Reject Quantity */}
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Reject / Defect Quantity</label>
                  <input 
                    type="number"
                    min={0}
                    value={moveData.rejectQuantity}
                    onChange={(e) => setMoveData({...moveData, rejectQuantity: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all font-mono"
                  />
                </div>
              </div>

              {moveData.rejectQuantity > 0 && (
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Defect Reason / Failure Cause *</label>
                  <select 
                    required
                    value={moveData.rejectReason}
                    onChange={(e) => setMoveData({...moveData, rejectReason: e.target.value})}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                  >
                    <option value="">-- Choose Failure Cause --</option>
                    <option value="Dimension Out of Spec">Dimension Out of Spec</option>
                    <option value="Internal Void (Ultrasonic Fail)">Internal Void (Ultrasonic Fail)</option>
                    <option value="Surface Cracks">Surface Cracks</option>
                    <option value="Hardness Out of Spec">Hardness Out of Spec</option>
                    <option value="Tooling Damage">Tooling Damage</option>
                    <option value="Straightness Defect">Straightness Defect</option>
                  </select>
                </div>
              )}

              {/* Comments */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Operational Notes</label>
                <textarea 
                  rows={2}
                  placeholder="Record furnace heat levels, saw calibrations, CNC parameters..."
                  value={moveData.comments}
                  onChange={(e) => setMoveData({...moveData, comments: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                ></textarea>
              </div>

              {/* Finished check */}
              <div className="flex items-center gap-2 pt-1">
                <input 
                  type="checkbox"
                  id="chk-finished"
                  checked={moveData.finished}
                  onChange={(e) => setMoveData({...moveData, finished: e.target.checked})}
                  className="rounded border-slate-200 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="chk-finished" className="text-xs font-semibold text-slate-700">
                  Mark complete sequence finished (Transfer to Finished Stock)
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setIsMoveOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors animate-pulse"
                >
                  Apply Movement State
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
