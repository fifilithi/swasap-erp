import React from "react";
import { 
  TrendingUp, AlertTriangle, Cpu, Layers, Clipboard, CheckCircle2, 
  Clock, ShieldCheck, ArrowRight, Bell, AlertCircle, Sparkles, Database 
} from "lucide-react";
import { RouteCard, BloomStock, InventoryItem, ActivityLog } from "../types";

interface DashboardProps {
  routeCards: RouteCard[];
  blooms: BloomStock[];
  inventory: InventoryItem[];
  logs: ActivityLog[];
  onNavigate: (tab: string) => void;
}

export function DashboardView({ routeCards, blooms, inventory, logs, onNavigate }: DashboardProps) {
  // Compute dashboard metrics
  const totalWip = routeCards.filter(r => r.status === "In Progress" || r.status === "Waiting" || r.status === "On Hold").length;
  const productionToday = routeCards.filter(r => r.status === "Completed").reduce((sum, r) => sum + r.progressUnits, 0);
  
  // Total Bloom stock units
  const totalBlooms = blooms.reduce((sum, b) => sum + b.availableQuantity, 0);
  const allocatedBlooms = blooms.reduce((sum, b) => sum + b.allocatedQuantity, 0);

  // Finished Goods in stock
  const finishedGoodsCount = inventory
    .filter(i => i.productType.toLowerCase().includes("finished"))
    .reduce((sum, i) => sum + i.stockQuantity, 0);

  // Reject Analysis
  const totalRejects = routeCards.reduce((sum, r) => sum + r.rejectsCount, 0);
  const totalUnitsStarted = routeCards.reduce((sum, r) => sum + r.quantity, 0);
  const rejectRate = totalUnitsStarted > 0 ? ((totalRejects / totalUnitsStarted) * 100).toFixed(1) : "0.0";

  // Late orders (Target date is past today, status is not Completed or Cancelled)
  const todayStr = new Date().toISOString().slice(0, 10);
  const lateOrders = routeCards.filter(r => r.status !== "Completed" && r.status !== "Cancelled" && r.targetDate < todayStr);

  // Dynamic alerts list
  const activeAlerts = [
    ...(lateOrders.map(r => ({
      id: `late-${r.id}`,
      type: "warning" as const,
      message: `Production Order ${r.productionOrderNumber} is late! Target was ${r.targetDate}.`,
      time: "Urgent"
    }))),
    ...(inventory.filter(i => i.stockQuantity <= 10).map(i => ({
      id: `low-${i.id}`,
      type: "danger" as const,
      message: `Low Stock Alert: ${i.itemCode} (${i.stockQuantity} remaining in ${i.warehouse}).`,
      time: "Attention"
    }))),
    ...(blooms.filter(b => b.availableQuantity <= 2).map(b => ({
      id: `bloom-low-${b.id}`,
      type: "info" as const,
      message: `Bloom stock ${b.bloomNumber} (Cast ${b.castNumber}) is running low.`,
      time: "Refill"
    })))
  ].slice(0, 5);

  return (
    <div id="dashboard-view" className="space-y-6 animate-fade-in">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold tracking-tight text-slate-900">Forging Line Overview</h1>
          <p className="text-slate-500 text-sm mt-1">Real-time production metrics, active raw material allocations, and system alerts.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => onNavigate("route-cards")}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
          >
            <Clipboard className="w-4 h-4" />
            Manage Route Cards
          </button>
          <button 
            onClick={() => onNavigate("pete")}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            Consult Pete
          </button>
        </div>
      </div>

      {/* KPI Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Production Today</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-display font-bold text-slate-900">{productionToday}</span>
              <span className="text-emerald-600 text-xs font-medium flex items-center">
                <TrendingUp className="w-3 h-3 mr-0.5" /> +12%
              </span>
            </div>
            <p className="text-slate-400 text-xs">axles dispatched</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Raw Bloom Stocks</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-display font-bold text-slate-900">{totalBlooms}</span>
              <span className="text-slate-400 text-xs">/ {allocatedBlooms} allocated</span>
            </div>
            <p className="text-slate-400 text-xs">pieces available in warehouse</p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Work in Progress (WIP)</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-display font-bold text-slate-900">{totalWip}</span>
              <span className="text-amber-600 text-xs font-medium">Active routes</span>
            </div>
            <p className="text-slate-400 text-xs">units currently on production line</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Reject Rate</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-display font-bold text-red-600">{rejectRate}%</span>
              <span className="text-slate-400 text-xs">{totalRejects} total</span>
            </div>
            <p className="text-slate-400 text-xs">heat, dimension, cracking fails</p>
          </div>
          <div className="p-3 bg-red-50 text-red-600 rounded-lg">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Charts & Alerts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SVG Live Chart Panel */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 font-display">Active Yield by Stage</h2>
              <p className="text-slate-400 text-xs">Stage-by-stage axle processing statistics</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center text-xs text-blue-600 font-medium">
                <span className="w-2.5 h-2.5 bg-blue-600 rounded-full mr-1"></span> Completed
              </span>
              <span className="flex items-center text-xs text-red-500 font-medium">
                <span className="w-2.5 h-2.5 bg-red-500 rounded-full mr-1"></span> Rejects
              </span>
            </div>
          </div>

          {/* Custom SVG Bar Graph */}
          <div className="h-64 w-full bg-slate-50/50 rounded-lg p-4 border border-slate-100 flex flex-col justify-between">
            <div className="flex-1 flex items-end justify-around gap-2 px-2">
              {/* Cutting */}
              <div className="flex flex-col items-center flex-1 h-full justify-end group">
                <div className="relative w-full flex justify-center gap-1 items-end h-[85%]">
                  <div className="w-5 bg-blue-600 hover:bg-blue-500 rounded-t-sm transition-all" style={{ height: "90%" }}></div>
                  <div className="w-2.5 bg-red-500 hover:bg-red-400 rounded-t-sm transition-all" style={{ height: "4%" }}></div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 mt-2 truncate max-w-[60px]">Cutting</span>
              </div>

              {/* Forging */}
              <div className="flex flex-col items-center flex-1 h-full justify-end group">
                <div className="relative w-full flex justify-center gap-1 items-end h-[85%]">
                  <div className="w-5 bg-blue-600 hover:bg-blue-500 rounded-t-sm transition-all" style={{ height: "70%" }}></div>
                  <div className="w-2.5 bg-red-500 hover:bg-red-400 rounded-t-sm transition-all" style={{ height: "8%" }}></div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 mt-2 truncate max-w-[60px]">Forging</span>
              </div>

              {/* Heat Treatment */}
              <div className="flex flex-col items-center flex-1 h-full justify-end group">
                <div className="relative w-full flex justify-center gap-1 items-end h-[85%]">
                  <div className="w-5 bg-blue-600 hover:bg-blue-500 rounded-t-sm transition-all" style={{ height: "45%" }}></div>
                  <div className="w-2.5 bg-red-500 hover:bg-red-400 rounded-t-sm transition-all" style={{ height: "15%" }}></div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 mt-2 truncate max-w-[60px]">Furnace</span>
              </div>

              {/* Machining */}
              <div className="flex flex-col items-center flex-1 h-full justify-end group">
                <div className="relative w-full flex justify-center gap-1 items-end h-[85%]">
                  <div className="w-5 bg-blue-600 hover:bg-blue-500 rounded-t-sm transition-all" style={{ height: "60%" }}></div>
                  <div className="w-2.5 bg-red-500 hover:bg-red-400 rounded-t-sm transition-all" style={{ height: "2%" }}></div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 mt-2 truncate max-w-[60px]">Machining</span>
              </div>

              {/* Painting */}
              <div className="flex flex-col items-center flex-1 h-full justify-end group">
                <div className="relative w-full flex justify-center gap-1 items-end h-[85%]">
                  <div className="w-5 bg-blue-600 hover:bg-blue-500 rounded-t-sm transition-all" style={{ height: "30%" }}></div>
                  <div className="w-2.5 bg-red-500 hover:bg-red-400 rounded-t-sm transition-all" style={{ height: "0%" }}></div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 mt-2 truncate max-w-[60px]">Painting</span>
              </div>

              {/* Inspection */}
              <div className="flex flex-col items-center flex-1 h-full justify-end group">
                <div className="relative w-full flex justify-center gap-1 items-end h-[85%]">
                  <div className="w-5 bg-blue-600 hover:bg-blue-500 rounded-t-sm transition-all" style={{ height: "80%" }}></div>
                  <div className="w-2.5 bg-red-500 hover:bg-red-400 rounded-t-sm transition-all" style={{ height: "18%" }}></div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 mt-2 truncate max-w-[60px]">Inspection</span>
              </div>
            </div>
            <div className="border-t border-slate-200 mt-1 pt-1 flex justify-between text-[9px] text-slate-400 px-2 font-mono">
              <span>0 units</span>
              <span>50 units</span>
              <span>100 units</span>
              <span>150+ units</span>
            </div>
          </div>
        </div>

        {/* Real-time Alerts & Notifications Center */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-slate-900 font-display flex items-center gap-2">
              <Bell className="w-5 h-5 text-blue-600 animate-pulse" />
              Critical Alerts
            </h2>
            <span className="bg-red-100 text-red-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {activeAlerts.length}
            </span>
          </div>

          <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
            {activeAlerts.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">
                <ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                All lines running normal. No critical alerts.
              </div>
            ) : (
              activeAlerts.map(alert => (
                <div 
                  key={alert.id}
                  className={`p-3 rounded-lg border flex items-start gap-3 transition-colors ${
                    alert.type === "danger" 
                      ? "bg-red-50 border-red-100 text-red-900" 
                      : alert.type === "warning"
                      ? "bg-amber-50 border-amber-100 text-amber-900"
                      : "bg-blue-50 border-blue-100 text-blue-900"
                  }`}
                >
                  <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${
                    alert.type === "danger" ? "text-red-600" : alert.type === "warning" ? "text-amber-600" : "text-blue-600"
                  }`} />
                  <div>
                    <p className="text-xs font-medium">{alert.message}</p>
                    <span className="text-[10px] font-mono text-slate-500 uppercase font-bold tracking-wider mt-1 block">
                      {alert.time}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* System Activity Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">System Operations Log</h2>
            <p className="text-slate-400 text-xs">Continuous record of allocations, state changes and certifications.</p>
          </div>
          <span className="text-xs font-mono text-slate-500 bg-white px-2 py-1 rounded border border-slate-100">
            Realtime Audit Trail
          </span>
        </div>
        <div className="overflow-x-auto max-h-60">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/50 text-slate-600 text-[11px] uppercase tracking-wider font-semibold border-b border-slate-200">
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3">Operator</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-2.5 font-mono text-slate-400 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-5 py-2.5 font-semibold text-slate-700 whitespace-nowrap">
                    {log.userName}
                  </td>
                  <td className="px-5 py-2.5">
                    <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full text-[10px] font-semibold whitespace-nowrap">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-slate-500">
                    {log.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
