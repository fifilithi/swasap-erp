import React, { useState } from "react";
import { 
  ShieldCheck, AlertTriangle, Plus, Search, FileText, CheckCircle2, 
  X, HelpCircle, Layers, FileSignature, Upload 
} from "lucide-react";
import { QualityInspection, RouteCard } from "../types";

interface QualityViewProps {
  inspections: QualityInspection[];
  routeCards: RouteCard[];
  stages: string[];
  currentUser: any;
  onAddInspection: (data: any) => Promise<any>;
}

export function QualityView({ inspections, routeCards, stages, currentUser, onAddInspection }: QualityViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [resultFilter, setResultFilter] = useState("All");

  const [isOpen, setIsOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [newInsp, setNewInsp] = useState({
    routeCardId: "",
    stageName: "Quality Inspection",
    dimensions: "Diameter: 150.2mm, Length: 1201.5mm, Straightness: +/- 0.5mm",
    hardness: "245 HB (Brinell Hardness)",
    result: "pass" as 'pass' | 'fail',
    ncrDetails: "",
    correctiveActions: ""
  });

  const filtered = inspections.filter(ins => {
    const s = `${ins.routeCardNumber} ${ins.inspectorName} ${ins.stageName} ${ins.result}`.toLowerCase();
    const matchesSearch = s.includes(searchTerm.toLowerCase());
    const matchesResult = resultFilter === "All" || ins.result === resultFilter;
    return matchesSearch && matchesResult;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!newInsp.routeCardId || !newInsp.result) {
      setFormError("All required fields must be completed.");
      return;
    }

    try {
      await onAddInspection({
        ...newInsp,
        inspectorName: currentUser.name
      });
      setIsOpen(false);
      // reset
      setNewInsp({
        routeCardId: "",
        stageName: "Quality Inspection",
        dimensions: "Diameter: 150.2mm, Length: 1201.5mm, Straightness: +/- 0.5mm",
        hardness: "245 HB (Brinell Hardness)",
        result: "pass",
        ncrDetails: "",
        correctiveActions: ""
      });
    } catch (err: any) {
      setFormError(err.message || "Failed to record quality check.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 font-display">Quality &amp; Metallurgy Inspections</h1>
          <p className="text-slate-500 text-xs mt-0.5">Ultrasonic testing logs, hardness records, dimensions checklist, and Non-Conformance Reports.</p>
        </div>
        <button 
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Log Inspection Certificate
        </button>
      </div>

      {/* Grid KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Pass Certificates</div>
            <div className="text-xl font-bold font-display text-emerald-600">
              {inspections.filter(i => i.result === "pass").length} Verified
            </div>
          </div>
          <CheckCircle2 className="w-8 h-8 text-emerald-500 opacity-20" />
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Non-Conformances (NCR)</div>
            <div className="text-xl font-bold font-display text-red-600">
              {inspections.filter(i => i.result === "fail").length} Failures
            </div>
          </div>
          <AlertTriangle className="w-8 h-8 text-red-500 opacity-20" />
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Avg Hardness recorded</div>
            <div className="text-xl font-bold font-display text-slate-700">240 HB</div>
          </div>
          <FileSignature className="w-8 h-8 text-blue-500 opacity-20" />
        </div>
      </div>

      {/* Filter panel */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="relative col-span-2">
          <input 
            type="text"
            placeholder="Search by inspector name, route card number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all font-mono"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <select 
          value={resultFilter}
          onChange={(e) => setResultFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
        >
          <option value="All">All Results</option>
          <option value="pass">Pass</option>
          <option value="fail">Fail (NCR)</option>
        </select>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-[10px] uppercase tracking-wider font-bold border-b border-slate-200">
                <th className="px-5 py-3">Route Card No.</th>
                <th className="px-5 py-3">Stage Checked</th>
                <th className="px-5 py-3">Inspector</th>
                <th className="px-5 py-3">Dimensions Calibrated</th>
                <th className="px-5 py-3 font-mono">Hardness HB</th>
                <th className="px-5 py-3">Date Checked</th>
                <th className="px-5 py-3">NCR Details</th>
                <th className="px-5 py-3 text-right">Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-slate-400">
                    No metallurgy quality inspections recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map(ins => (
                  <tr key={ins.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-4 font-mono font-bold text-slate-900">{ins.routeCardNumber}</td>
                    <td className="px-5 py-4 font-semibold text-slate-600">{ins.stageName}</td>
                    <td className="px-5 py-4 text-slate-700 font-semibold">{ins.inspectorName}</td>
                    <td className="px-5 py-4 text-slate-500 max-w-xs truncate" title={ins.dimensions}>
                      {ins.dimensions}
                    </td>
                    <td className="px-5 py-4 text-slate-600 font-mono font-semibold">{ins.hardness}</td>
                    <td className="px-5 py-4 font-mono text-slate-400">
                      {new Date(ins.createdAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-slate-500 max-w-xs truncate" title={ins.ncrDetails}>
                      {ins.result === "fail" ? (
                        <div className="text-red-600 font-semibold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {ins.ncrDetails || "NCR Registered"}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">No defects</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        ins.result === "pass" 
                          ? "bg-emerald-100 text-emerald-800" 
                          : "bg-red-100 text-red-800"
                      }`}>
                        {ins.result === "pass" ? "Pass" : "NCR Fail"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* LOG INSPECTION MODAL */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-xl overflow-hidden border border-slate-200 animate-fade-in">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-semibold font-display text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                Record Quality Certificate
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Active Route Card *</label>
                  <select 
                    required
                    value={newInsp.routeCardId}
                    onChange={(e) => setNewInsp({...newInsp, routeCardId: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  >
                    <option value="">-- Choose Route Card --</option>
                    {routeCards.filter(r => r.status !== "Cancelled").map(rc => (
                      <option key={rc.id} value={rc.id}>
                        {rc.routeCardNumber} - {rc.product} ({rc.quantity} axles)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Operation Level / Stage *</label>
                  <select 
                    value={newInsp.stageName}
                    onChange={(e) => setNewInsp({...newInsp, stageName: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    {stages.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Hardness Standard (HB)</label>
                  <input 
                    type="text" value={newInsp.hardness}
                    onChange={(e) => setNewInsp({...newInsp, hardness: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Pass / Fail Verification *</label>
                  <select 
                    value={newInsp.result}
                    onChange={(e) => setNewInsp({...newInsp, result: e.target.value as any})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  >
                    <option value="pass">PASS (Meets metallurgical specification)</option>
                    <option value="fail">FAIL (Issue Non-Conformance Report)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-500">Dimension Calibrations Checklist (Micrometer Specs)</label>
                <input 
                  type="text" value={newInsp.dimensions}
                  onChange={(e) => setNewInsp({...newInsp, dimensions: e.target.value})}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>

              {newInsp.result === "fail" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-red-50 border border-red-100 rounded-lg">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold uppercase text-red-700">Non-Conformance (NCR) Details *</label>
                    <textarea 
                      rows={2} required placeholder="Record surface fractures, dimensional defects, heat treat failures..."
                      value={newInsp.ncrDetails}
                      onChange={(e) => setNewInsp({...newInsp, ncrDetails: e.target.value})}
                      className="w-full p-2 bg-white border border-red-200 rounded text-xs"
                    ></textarea>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold uppercase text-red-700">CAPA Corrective / Preventative Actions *</label>
                    <textarea 
                      rows={2} required placeholder="Corrective actions requested, tool recalibrations, scrap directives..."
                      value={newInsp.correctiveActions}
                      onChange={(e) => setNewInsp({...newInsp, correctiveActions: e.target.value})}
                      className="w-full p-2 bg-white border border-red-200 rounded text-xs"
                    ></textarea>
                  </div>
                </div>
              )}

              {/* Upload image mock */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-500">Attach Ultrasonic Scan / Fractography Photos</label>
                <div className="border border-dashed border-slate-200 rounded-lg p-3 text-center flex items-center justify-center gap-1 cursor-pointer hover:bg-slate-50 transition-colors text-xs text-slate-500">
                  <Upload className="w-4 h-4 text-slate-400" />
                  <span>Attach micrograph scan photos (MIME format)</span>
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
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
                >
                  Confirm Certification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
