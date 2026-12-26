import React, { useState } from "react";
import { 
  Truck, Plus, Search, Check, AlertTriangle, X, FileSignature, 
  FileText, ClipboardCheck, ArrowUpRight 
} from "lucide-react";
import { DispatchRecord, RouteCard } from "../types";

interface DispatchViewProps {
  dispatchRecords: DispatchRecord[];
  routeCards: RouteCard[];
  currentUser: any;
  onDispatchAxles: (data: any) => Promise<any>;
}

export function DispatchView({ dispatchRecords, routeCards, currentUser, onDispatchAxles }: DispatchViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [formError, setFormError] = useState("");

  const [formData, setFormData] = useState({
    routeCardId: "",
    courierTracking: "Direct Flatbed Truck Delivery",
    recipientName: "Site Receiving Clerk",
    quantityDispatched: 0
  });

  const filtered = dispatchRecords.filter(d => {
    const s = `${d.routeCardNumber} ${d.customer} ${d.deliveryNoteNumber} ${d.courierTracking}`.toLowerCase();
    return s.includes(searchTerm.toLowerCase());
  });

  const handleOpenDispatch = (rc: RouteCard) => {
    setFormData({
      routeCardId: rc.id,
      courierTracking: "Direct Flatbed Truck Delivery",
      recipientName: "Site Receiving Clerk",
      quantityDispatched: rc.quantity
    });
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!formData.routeCardId) {
      setFormError("Selected Route Card is required.");
      return;
    }

    try {
      await onDispatchAxles(formData);
      setIsOpen(false);
    } catch (err: any) {
      setFormError(err.message || "Error completing dispatch.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 font-display">Dispatch &amp; Delivery Management</h1>
          <p className="text-slate-500 text-xs mt-0.5">Issue delivery notes, shipping lists, courier tracking numbers, and finished goods transfers.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Table of active dispatches */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-semibold text-slate-800 font-display">Dispatched History</h2>
            <div className="relative w-48 sm:w-64">
              <input 
                type="text"
                placeholder="Search delivery notes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-500 transition-all"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2" />
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                  <th className="p-3">DN Number</th>
                  <th className="p-3">Route Card</th>
                  <th className="p-3">Customer Client</th>
                  <th className="p-3">Qty Dispatched</th>
                  <th className="p-3">Tracking Details</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-mono">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-3 py-6 text-center text-slate-400 font-sans italic">
                      No dispatched records found.
                    </td>
                  </tr>
                ) : (
                  filtered.map(rec => (
                    <tr key={rec.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-bold text-slate-900">{rec.deliveryNoteNumber}</td>
                      <td className="p-3 font-bold text-slate-600">{rec.routeCardNumber}</td>
                      <td className="p-3 font-sans font-semibold text-slate-700">{rec.customer}</td>
                      <td className="p-3 font-bold text-slate-800">{rec.quantityDispatched} axles</td>
                      <td className="p-3 font-sans text-slate-500">{rec.courierTracking}</td>
                      <td className="p-3 text-slate-400">{rec.dateDispatched}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Col: Pending queue of route cards ready for dispatch */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-800 font-display flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-600" />
            Pending Dispatch Queue
          </h2>
          <p className="text-slate-400 text-xs">Route cards completed at inspection level waiting for courier delivery setup.</p>

          <div className="space-y-3 max-h-[350px] overflow-y-auto">
            {routeCards.filter(r => r.status === "Completed" && !dispatchRecords.some(d => d.routeCardId === r.id)).length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs">
                No active route cards ready for dispatch. Completed inspection lines will populate here.
              </div>
            ) : (
              routeCards.filter(r => r.status === "Completed" && !dispatchRecords.some(d => d.routeCardId === r.id)).map(rc => (
                <div key={rc.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex justify-between items-center">
                  <div className="space-y-0.5">
                    <span className="font-mono font-bold text-slate-900">RC-{rc.routeCardNumber}</span>
                    <span className="text-[10px] text-slate-500 font-semibold block">{rc.product}</span>
                    <span className="text-[10px] text-slate-400 font-medium block">Customer: {rc.customer}</span>
                  </div>
                  <button 
                    onClick={() => handleOpenDispatch(rc)}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold flex items-center gap-0.5 transition-colors"
                  >
                    Dispatch <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* DISPATCH SETUP MODAL */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 animate-fade-in">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-semibold font-display text-slate-900 flex items-center gap-1.5">
                <Truck className="w-5 h-5 text-emerald-600" />
                Setup Dispatch Shipment
              </h2>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-700 rounded-lg text-xs font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-500">Logistics Tracking Standard / Courier Carrier</label>
                <input 
                  type="text" required
                  placeholder="e.g. flatbed truck, shipping line code..."
                  value={formData.courierTracking}
                  onChange={(e) => setFormData({...formData, courierTracking: e.target.value})}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Quantity to Dispatch</label>
                  <input 
                    type="number" required min={1}
                    value={formData.quantityDispatched}
                    onChange={(e) => setFormData({...formData, quantityDispatched: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Recipient Representative</label>
                  <input 
                    type="text" required
                    placeholder="e.g. Site supervisor name"
                    value={formData.recipientName}
                    onChange={(e) => setFormData({...formData, recipientName: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button 
                  type="button" onClick={() => setIsOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                >
                  Authorize Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
