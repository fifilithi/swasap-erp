import React, { useState } from "react";
import { 
  Search, ShieldAlert, GitMerge, Layers, User, Settings, CheckCircle2, 
  ArrowDown, Truck, AlertTriangle, Calendar, FileText, Barcode 
} from "lucide-react";

interface TraceabilityViewProps {
  routeCards: any[];
  onFetchTraceability: (rcId: string) => Promise<any>;
}

export function TraceabilityView({ routeCards, onFetchTraceability }: TraceabilityViewProps) {
  const [selectedRcId, setSelectedRcId] = useState("");
  const [traceData, setTraceData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleTrace = async (id: string) => {
    if (!id) return;
    setLoading(true);
    setError("");
    setTraceData(null);
    try {
      const data = await onFetchTraceability(id);
      setTraceData(data);
    } catch (err: any) {
      setError(err.message || "Failed to trace axle genealogy. Please check the Route Card number.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 font-display">Full Material Genealogy</h1>
        <p className="text-slate-500 text-xs mt-0.5">Instant traceback from any finished axle to original cast, heat, supplier, and date received.</p>
      </div>

      {/* Select Box search */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-3">
        <select 
          value={selectedRcId}
          onChange={(e) => setSelectedRcId(e.target.value)}
          className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all font-mono"
        >
          <option value="">-- Select Route Card / Production Job to Trace --</option>
          {routeCards.map(rc => (
            <option key={rc.id} value={rc.id}>
              Route Card: {rc.routeCardNumber} | Job: {rc.jobNumber} - {rc.product} ({rc.quantity} pcs)
            </option>
          ))}
        </select>
        
        <button 
          onClick={() => handleTrace(selectedRcId)}
          disabled={loading || !selectedRcId}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm shrink-0"
        >
          <GitMerge className="w-4 h-4" />
          {loading ? "Tracing..." : "Track Axle Genealogy"}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 text-red-700 rounded-xl text-xs font-semibold flex items-start gap-2">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Genealogy tree canvas */}
      {traceData ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Column 1: Tree visualization */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
            <h2 className="text-base font-semibold text-slate-900 font-display">End-to-End Traceability Tree</h2>

            <div className="relative pl-6 space-y-6 border-l border-blue-200">
              {/* NODE 1: DISPATCH */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full border-4 border-blue-200 bg-blue-600"></div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 space-y-2">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-blue-600 font-mono">1. Packing &amp; Dispatch Goods</span>
                  {traceData.dispatch ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div><span className="text-slate-400">Delivery Note:</span> <span className="font-mono font-semibold text-slate-700">{traceData.dispatch.deliveryNoteNumber}</span></div>
                      <div><span className="text-slate-400">Date Dispatched:</span> <span className="font-mono font-semibold text-slate-700">{traceData.dispatch.dateDispatched}</span></div>
                      <div><span className="text-slate-400">Courier Tracking:</span> <span className="font-semibold text-slate-700">{traceData.dispatch.courierTracking}</span></div>
                      <div><span className="text-slate-400">Recipient Clerk:</span> <span className="font-semibold text-slate-700">{traceData.dispatch.recipientName}</span></div>
                    </div>
                  ) : (
                    <div className="text-slate-400 text-xs italic">Axles are in-process. Dispatched records are currently pending.</div>
                  )}
                </div>
              </div>

              {/* NODE 2: QUALITY */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full border-4 border-blue-200 bg-blue-600"></div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 space-y-2">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-blue-600 font-mono">2. Metallurgy &amp; Quality Inspection</span>
                  {traceData.qualityChecks.length > 0 ? (
                    <div className="space-y-3">
                      {traceData.qualityChecks.map((qc: any) => (
                        <div key={qc.id} className="border-t border-slate-200/60 pt-2 first:border-0 first:pt-0 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <div><span className="text-slate-400">Dimensions:</span> <span className="font-mono font-semibold text-slate-700">{qc.dimensions}</span></div>
                          <div><span className="text-slate-400">Hardness Test:</span> <span className="font-mono font-semibold text-slate-700">{qc.hardness}</span></div>
                          <div><span className="text-slate-400">Inspector:</span> <span className="font-semibold text-slate-700">{qc.inspectorName}</span></div>
                          <div>
                            <span className="text-slate-400">Result:</span>&nbsp;
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              qc.result === "pass" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                            }`}>
                              {qc.result.toUpperCase()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-400 text-xs italic">Inspection verification is still in progress.</div>
                  )}
                </div>
              </div>

              {/* NODE 3: PRODUCTION STAGES TIMELINE */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full border-4 border-blue-200 bg-blue-600"></div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 space-y-2">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-blue-600 font-mono">3. Sequential Production Stages &amp; Clocking Logs</span>
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {traceData.timeline.map((hist: any) => (
                      <div key={hist.id} className="text-xs bg-white p-2.5 rounded border border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shadow-sm">
                        <div>
                          <div className="font-bold text-slate-800">{hist.stageName}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            Machine: <span className="font-mono text-slate-700">{hist.machine || "N/A"}</span> | Operator: <span className="font-semibold text-slate-700">{hist.operator || "Not Assigned"}</span>
                          </div>
                          <div className="text-[9px] text-slate-400 mt-1 flex flex-wrap gap-x-2">
                            <span>Started: <span className="font-mono">{hist.startTime ? new Date(hist.startTime).toLocaleString() : "N/A"}</span></span>
                            {hist.finishTime && (
                              <>
                                <span>•</span>
                                <span>Ended: <span className="font-mono">{new Date(hist.finishTime).toLocaleString()}</span></span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-left sm:text-right flex flex-wrap sm:flex-col items-center sm:items-end gap-1.5">
                          <span className="inline-block px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[9px] font-mono font-bold">
                            Yield: {hist.quantityCompleted || 0} Units
                          </span>
                          {hist.durationStr && (
                            <span className="inline-block px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[9px] font-mono font-bold" title="Processing Duration">
                              ⏱️ Time: {hist.durationStr}
                            </span>
                          )}
                          {hist.rejectQuantity > 0 && (
                            <div className="text-[9px] text-red-500 font-bold font-mono">({hist.rejectQuantity} rejects: {hist.rejectReason})</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* NODE 4: STOCKS ALLOCATION */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full border-4 border-blue-200 bg-blue-600"></div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 space-y-1">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-blue-600 font-mono">4. Raw Material Allocation Logs</span>
                  {traceData.allocations.map((a: any) => (
                    <div key={a.id} className="text-xs grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                      <div><span className="text-slate-400">Bloom Allocated:</span> <span className="font-mono font-semibold text-slate-700">{a.bloomNumber}</span></div>
                      <div><span className="text-slate-400">Allocated By:</span> <span className="font-semibold text-slate-700">{a.allocatedBy}</span></div>
                    </div>
                  ))}
                </div>
              </div>

              {/* NODE 4.5: BILLETS GENERATED FROM BLOOM */}
              {traceData.billets && traceData.billets.length > 0 && (
                <div className="relative">
                  <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full border-4 border-blue-200 bg-blue-600"></div>
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 space-y-2">
                    <span className="text-[10px] uppercase font-extrabold tracking-wider text-blue-600 font-mono">4.5 Billet Cutting Splits (Genealogy Ancestors)</span>
                    <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto">
                      {traceData.billets.map((billet: any) => (
                        <div key={billet.id} className="text-xs bg-white p-2 rounded border border-slate-100 flex justify-between items-center font-mono">
                          <div>
                            <div className="font-bold text-slate-800 text-[10px]">{billet.code}</div>
                            <div className="text-[9px] text-slate-400">
                              Cast: {billet.cast} | Heat: {billet.heat} | Parent Bloom: {billet.parentBloom}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="inline-block px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[9px] font-bold">
                              {billet.weight} kg
                            </span>
                            <div className="text-[9px] text-slate-400 mt-0.5">{billet.length} mm</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* NODE 5: RAW BLOOM */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full border-4 border-blue-200 bg-blue-600"></div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 space-y-2">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-blue-600 font-mono">5. Original Bloom Receipt (Cast &amp; Heat)</span>
                  {traceData.bloomMaterial ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div><span className="text-slate-400">Bloom Serial:</span> <span className="font-mono font-bold text-slate-800">{traceData.bloomMaterial.bloomNumber}</span></div>
                      <div><span className="text-slate-400">Material Grade:</span> <span className="font-bold text-slate-800">{traceData.bloomMaterial.grade}</span></div>
                      <div><span className="text-slate-400">Cast Number:</span> <span className="font-mono font-semibold text-slate-700">{traceData.bloomMaterial.castNumber}</span></div>
                      <div><span className="text-slate-400">Heat Number:</span> <span className="font-mono font-semibold text-slate-700">{traceData.bloomMaterial.heatNumber}</span></div>
                      <div><span className="text-slate-400">Supplier Mill:</span> <span className="font-semibold text-slate-700">{traceData.bloomMaterial.supplier}</span></div>
                      <div><span className="text-slate-400">Date Received:</span> <span className="font-mono font-semibold text-slate-700">{traceData.bloomMaterial.dateReceived}</span></div>
                    </div>
                  ) : (
                    <div className="text-slate-400 text-xs italic">No raw steel material allocation found.</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: Side audit Summary card */}
          <div className="space-y-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-semibold text-slate-900 font-display">Genealogy Certificate</h3>
              <div className="border border-slate-100 p-4 rounded-lg text-xs space-y-3 font-mono">
                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[9px] font-bold">Route Card</span>
                  <span className="text-sm font-bold text-slate-900">{traceData.routeCard.routeCardNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[9px] font-bold">Job / Production Order</span>
                  <span className="font-bold text-slate-700">{traceData.routeCard.jobNumber}</span>
                  <span className="block text-[10px] text-slate-400">{traceData.routeCard.productionOrderNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[9px] font-bold">Product Specification</span>
                  <span className="font-bold text-slate-700">{traceData.routeCard.product}</span>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[9px] font-bold">Customer Client</span>
                  <span className="font-bold text-slate-700">{traceData.routeCard.customer}</span>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[9px] font-bold">Yield Audit</span>
                  <span className="font-bold text-slate-700">{traceData.routeCard.quantity} total axles</span>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[9px] font-bold">Total Scrap / Rejects</span>
                  <span className="font-bold text-red-600">{traceData.routeCard.rejectsCount} rejected</span>
                </div>
              </div>

              {/* Print action mock */}
              <button 
                onClick={() => window.print()}
                className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm"
              >
                <FileText className="w-4 h-4" /> Print Material Certificate
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center max-w-xl mx-auto space-y-3">
          <Barcode className="w-12 h-12 text-blue-500 mx-auto opacity-30 animate-pulse" />
          <h3 className="text-base font-semibold text-slate-900 font-display">Genelogical Search Ready</h3>
          <p className="text-slate-500 text-xs">Choose any route card from the dropdown to instantly construct the full material pedigree from raw bloom to dispatch.</p>
        </div>
      )}
    </div>
  );
}
