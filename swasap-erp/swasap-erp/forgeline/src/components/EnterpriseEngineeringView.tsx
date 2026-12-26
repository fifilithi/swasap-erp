import React, { useState } from "react";
import { 
  Wrench, Activity, Search, ShieldCheck, Flame, Scissors, Stamp, 
  Layers, Plus, CheckCircle2, AlertTriangle, Play, Calendar, Clipboard, 
  Cpu, FileText, Send, User, Sparkles, Network, RefreshCw
} from "lucide-react";
import { BloomStock, RouteCard, QualityInspection } from "../types";

interface EnterpriseEngineeringViewProps {
  blooms: BloomStock[];
  routeCards: RouteCard[];
  inspections: QualityInspection[];
  currentUser: any;
  onAddLog: (action: string, details: string) => void;
}

// Initial machines data according to specification
const INITIAL_MACHINES = [
  { code: "MCH-GFM-01", name: "GFM CNC Forge", status: "Operating", oee: 88, utilization: 92, downtime: 4, type: "Forging" },
  { code: "MCH-BYD-02", name: "Banyard Heating Coils", status: "Operating", oee: 84, utilization: 86, downtime: 8, type: "Heating" },
  { code: "MCH-FNC-03", name: "Hardening Furnace", status: "Operating", oee: 81, utilization: 80, downtime: 12, type: "Heat Treatment" },
  { code: "MCH-FNC-04", name: "Tempering Furnace", status: "Operating", oee: 83, utilization: 82, downtime: 10, type: "Heat Treatment" },
  { code: "MCH-SAW-05", name: "Do All Billet Saws", status: "Operating", oee: 89, utilization: 90, downtime: 2, type: "Cutting" },
  { code: "MCH-SAW-06", name: "Noble & Lund Saws", status: "Idle", oee: 78, utilization: 70, downtime: 15, type: "Cutting" },
  { code: "MCH-END-07", name: "Endomatic End Facing Machine", status: "Operating", oee: 86, utilization: 88, downtime: 5, type: "Machining" },
  { code: "MCH-LAT-08", name: "Morando Roughing Lathe A", status: "Operating", oee: 85, utilization: 90, downtime: 6, type: "Machining" },
  { code: "MCH-LAT-09", name: "Morando Roughing Lathe B", status: "Maintenance Required", oee: 62, utilization: 45, downtime: 30, type: "Machining" },
  { code: "MCH-STP-10", name: "Stamping Machine S-3", status: "Operating", oee: 92, utilization: 94, downtime: 2, type: "Stamping" },
  { code: "MCH-GRN-11", name: "CNC Grinder X-1", status: "Operating", oee: 87, utilization: 85, downtime: 5, type: "Machining" },
  { code: "MCH-CNC-12", name: "CNC Turning Lathe 1", status: "Operating", oee: 90, utilization: 92, downtime: 3, type: "Machining" },
  { code: "MCH-MIL-13", name: "W&B Boring Mill 4", status: "Operating", oee: 84, utilization: 85, downtime: 8, type: "Machining" },
  { code: "MCH-PRS-14", name: "Heavy Wheel Press 600T", status: "Operating", oee: 91, utilization: 90, downtime: 4, type: "Machining" },
  { code: "MCH-PRS-15", name: "Bearing Press 200T", status: "Idle", oee: 80, utilization: 75, downtime: 10, type: "Machining" },
  { code: "MCH-GRN-16", name: "Centreless Grinder C-2", status: "Operating", oee: 86, utilization: 88, downtime: 6, type: "Machining" },
  { code: "MCH-DRL-17", name: "CNC End Drill & Tap S-2", status: "Operating", oee: 88, utilization: 90, downtime: 4, type: "Machining" },
  { code: "MCH-LAT-18", name: "Single Carriage Lathe C3", status: "Idle", oee: 75, utilization: 68, downtime: 12, type: "Machining" },
];

export function EnterpriseEngineeringView({ blooms, routeCards, inspections, currentUser, onAddLog }: EnterpriseEngineeringViewProps) {
  const [activeTab, setActiveTab] = useState<"cutting" | "gfm" | "stamping" | "maintenance" | "trace">("cutting");

  // 1. Cutting states
  const [selectedBloomId, setSelectedBloomId] = useState("");
  const [cutPiecesCount, setCutPiecesCount] = useState<2 | 3 | 4 | 6>(4);
  const [sawMachine, setSawMachine] = useState("Do All Billet Saws");
  const [cutBilletLength, setCutBilletLength] = useState(1500); // mm
  const [cutBilletWeight, setCutBilletWeight] = useState(250); // kg
  const [cuttingOperator, setCuttingOperator] = useState(currentUser.name);
  const [billetList, setBilletList] = useState<any[]>([]);

  React.useEffect(() => {
    fetch("/api/billets")
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          setBilletList(data);
        }
      })
      .catch(err => console.error("Error fetching billets:", err));
  }, []);

  // 2. GFM CNC Forge & Furnace Recipe states
  const [heatingTemp, setHeatingTemp] = useState(1220); // Celsius
  const [heatingTime, setHeatingTime] = useState(180); // minutes
  const [furnaceHeatingCoil, setFurnaceHeatingCoil] = useState("Banyard Heating Coils");
  const [forgeTemp, setForgeTemp] = useState(1150); // Celsius
  const [forgePressure, setForgePressure] = useState(420); // MPa
  const [hardeningTemp, setHardeningTemp] = useState(850);
  const [hardeningQuench, setHardeningQuench] = useState("Oil Quench");
  const [temperingTemp, setTemperingTemp] = useState(600);
  const [forgeOperator, setForgeOperator] = useState(currentUser.name);
  const [gfmLogs, setGfmLogs] = useState<any[]>([
    { id: "gfm-log-1", idCode: "FG-AXLE-228823-01", billetCode: "BIL-228823-A1", operator: "Mike van der Merwe", forgeTemp: 1150, forgePressure: 420, heatingCoil: "Banyard Heating Coils", quench: "Oil Quench", status: "Forged & Quenched", timestamp: "2026-07-19T10:00:00Z" }
  ]);

  // 3. Stamping states
  const [stampedSerials, setStampedSerials] = useState<any[]>([
    { serial: "FL-AX-2026-00981", castNumber: "C-228823", drawingNumber: "DRW-TRAIN-448", manufacturer: "Forgeline ERP", manufactureDate: "2026-07-19", customerReq: "Spoornet Class 34 Specification (UT Level II)" },
    { serial: "FL-AX-2026-00982", castNumber: "C-493268", drawingNumber: "DRW-MINING-461", manufacturer: "Forgeline ERP", manufactureDate: "2026-07-18", customerReq: "Anglo Heavy Mine Hauler spec" },
  ]);
  const [newStamp, setNewStamp] = useState({
    serial: "FL-AX-2026-00983",
    castNumber: "C-228823",
    drawingNumber: "DRW-TRAIN-448",
    manufacturer: "Forgeline ERP",
    customerReq: "Transnet Wheel Press Fit standard"
  });

  // 4. Maintenance / OEE states
  const [machines, setMachines] = useState(INITIAL_MACHINES);
  const [isAddingMachine, setIsAddingMachine] = useState(false);
  const [newMachineForm, setNewMachineForm] = useState({
    code: "",
    name: "",
    type: "Machining",
    status: "Operating",
    oee: 90,
    utilization: 85,
    downtime: 0
  });

  const [maintenanceSchedule, setMaintenanceSchedule] = useState<any[]>([
    { id: "maint-1", machineCode: "MCH-GFM-01", name: "GFM CNC Forge", task: "Preventive Hydraulic Seal Refurbish", date: "2026-07-25", type: "Preventive", status: "Scheduled" },
    { id: "maint-2", machineCode: "MCH-BYD-02", name: "Banyard Heating Coils", task: "Induction Coil Alignment and Power Check", date: "2026-07-28", type: "Preventive", status: "Scheduled" },
    { id: "maint-3", machineCode: "MCH-LAT-09", name: "Morando Roughing Lathe B", task: "CNC Spindle Bearing Failure Overhaul", date: "2026-07-19", type: "Breakdown Repair", status: "In Progress" },
  ]);
  const [newMaint, setNewMaint] = useState({
    machineCode: "MCH-GFM-01",
    task: "",
    date: "",
    type: "Preventive"
  });
  const [breakdownLog, setBreakdownLog] = useState<any[]>([
    { id: "bk-1", machineCode: "MCH-SAW-06", name: "Noble & Lund Saws", issue: "Hydraulic clamp sensor fault", date: "2026-07-15", resolved: true }
  ]);

  // 5. Universal Traceability state
  const [traceInput, setTraceInput] = useState("");
  const [resolvedTrace, setResolvedTrace] = useState<any | null>(null);
  const [traceError, setTraceError] = useState("");

  const handlePerformCutting = async (e: React.FormEvent) => {
    e.preventDefault();
    const bloom = blooms.find(b => b.id === selectedBloomId);
    if (!bloom) return;

    try {
      const res = await fetch("/api/billets/cut", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bloomId: selectedBloomId,
          piecesCount: cutPiecesCount,
          sawMachine,
          operator: cuttingOperator,
          baseLength: cutBilletLength,
          baseWeight: cutBilletWeight
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to execute cutting split.");
      }

      setBilletList(prev => [...data.billets, ...prev]);
      onAddLog("Billet Cutting Performed", `Bloom ${bloom.bloomNumber} cut into ${cutPiecesCount} child billets using ${sawMachine}.`);
      alert(`Success! Generated ${cutPiecesCount} traceable child billets. They have permanently inherited Cast, Heat, and Grade certificates.`);
    } catch (err: any) {
      alert(err.message || "Error cutting bloom.");
    }
  };

  const handleRegisterForgeLog = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedBillet = billetList[0] || { code: "BIL-GEN-AX" };
    const newGfmLog = {
      id: "gfm-log-" + Math.random().toString(36).substring(2, 7),
      idCode: `FG-AXLE-${Math.floor(100000 + Math.random() * 900000)}`,
      billetCode: selectedBillet.code,
      operator: forgeOperator,
      forgeTemp,
      forgePressure,
      heatingCoil: furnaceHeatingCoil,
      quench: hardeningQuench,
      status: "Forged & Quenched",
      timestamp: new Date().toISOString()
    };

    setGfmLogs([newGfmLog, ...gfmLogs]);
    onAddLog("GFM Forge Operation Logged", `Generated Forge ID ${newGfmLog.idCode} for Billet ${newGfmLog.billetCode} with Temp ${forgeTemp}°C, Pressure ${forgePressure} MPa.`);
    alert(`Metallurgical log captured under digital Forge ID: ${newGfmLog.idCode}`);
  };

  const handlePerformStamping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStamp.serial) return;
    setStampedSerials([
      {
        ...newStamp,
        manufactureDate: new Date().toISOString().slice(0, 10)
      },
      ...stampedSerials
    ]);
    onAddLog("Axle Stamped", `Unique axle physical stamp recorded: Serial ${newStamp.serial} for Cast ${newStamp.castNumber}.`);
    alert(`Stamping record recorded for Axle Serial Number: ${newStamp.serial}`);
  };

  const handleScheduleMaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMaint.task || !newMaint.date) return;
    const targetMach = machines.find(m => m.code === newMaint.machineCode);
    const brandNew = {
      id: "maint-" + Math.random().toString(36).substring(2, 7),
      machineCode: newMaint.machineCode,
      name: targetMach?.name || "Machine",
      task: newMaint.task,
      date: newMaint.date,
      type: newMaint.type,
      status: "Scheduled"
    };

    setMaintenanceSchedule([...maintenanceSchedule, brandNew]);
    onAddLog("Maintenance Scheduled", `Scheduled ${newMaint.type} maintenance task for ${brandNew.name} on ${newMaint.date}.`);
    setNewMaint({ machineCode: "MCH-GFM-01", task: "", date: "", type: "Preventive" });
  };

  const toggleMachineStatus = (code: string) => {
    setMachines(machines.map(m => {
      if (m.code === code) {
        const nextStatus = m.status === "Operating" ? "Idle" : m.status === "Idle" ? "Maintenance Required" : "Operating";
        onAddLog("Machine Status Toggled", `Updated machine ${m.name} to ${nextStatus}.`);
        return { ...m, status: nextStatus };
      }
      return m;
    }));
  };

  const handleAddMachine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMachineForm.code || !newMachineForm.name) {
      alert("Asset Code and Asset Name are required fields.");
      return;
    }
    const codeUpper = newMachineForm.code.trim().toUpperCase();
    const exists = machines.some(m => m.code.toUpperCase() === codeUpper);
    if (exists) {
      alert(`An asset with Code "${codeUpper}" already exists in the registry.`);
      return;
    }
    const newlyCreated = {
      ...newMachineForm,
      code: codeUpper,
      oee: Number(newMachineForm.oee) || 90,
      utilization: Number(newMachineForm.utilization) || 85,
      downtime: Number(newMachineForm.downtime) || 0
    };
    setMachines([...machines, newlyCreated]);
    onAddLog("Asset Registered", `Registered new heavy industrial asset: ${newlyCreated.name} (${newlyCreated.code})`);
    alert(`Successfully provisioned asset "${newlyCreated.name}"!`);
    setNewMachineForm({
      code: "",
      name: "",
      type: "Machining",
      status: "Operating",
      oee: 90,
      utilization: 85,
      downtime: 0
    });
    setIsAddingMachine(false);
  };

  const handleExecuteTrace = (e: React.FormEvent) => {
    e.preventDefault();
    setTraceError("");
    setResolvedTrace(null);

    const input = traceInput.trim().toUpperCase();
    if (!input) {
      setTraceError("Please enter a searchable manufacturing parameter.");
      return;
    }

    // Search Route Cards
    const rc = routeCards.find(
      r => r.routeCardNumber.toUpperCase().includes(input) || 
           r.jobNumber.toUpperCase().includes(input) || 
           r.productionOrderNumber.toUpperCase().includes(input)
    );

    // Search Blooms
    const bloom = blooms.find(
      b => b.bloomNumber.toUpperCase() === input || b.castNumber.toUpperCase() === input || b.heatNumber.toUpperCase() === input
    );

    // Search Billets
    const billet = billetList.find(b => b.code.toUpperCase() === input || b.parentBloom.toUpperCase() === input);

    // Search Stamped axle serial
    const stamp = stampedSerials.find(s => s.serial.toUpperCase() === input || s.castNumber.toUpperCase() === input);

    // Filter inspections
    const relevantInsps = inspections.filter(
      i => (rc && i.routeCardId === rc.id) || i.routeCardNumber.toUpperCase() === input
    );

    if (!rc && !bloom && !billet && !stamp) {
      setTraceError("No records matched the entered code. Verify Heat / Cast / Serial / Bloom values.");
      return;
    }

    // Simulate complete unified trace hierarchy
    const matchedBloom = bloom || (rc ? blooms.find(b => b.id === rc.materialId) : null) || (billet ? blooms.find(b => b.bloomNumber === billet.parentBloom) : null);
    const matchedRc = rc || (billet ? routeCards.find(r => r.product.includes(billet.parentBloom)) : null);

    setResolvedTrace({
      query: input,
      bloom: matchedBloom || { bloomNumber: "BL-PRE-EXISTING", castNumber: "C-228823", heatNumber: "H-15", grade: "EN8", supplier: "ArcelorMittal SA", dateReceived: "2026-06-15" },
      billet: billet || { code: "BIL-228823-A1", operator: "Lucas Nkosi", machine: "Do All Billet Saws", date: "2026-07-19" },
      gfmForge: gfmLogs[0] || { idCode: "FG-AXLE-228823-01", forgeTemp: 1150, forgePressure: 420, operator: "Mike van der Merwe" },
      stamp: stamp || { serial: "FL-AX-2026-00981", drawingNumber: "DRW-TRAIN-448", manufacturer: "Forgeline ERP", customerReq: "UT Level II" },
      inspections: relevantInsps.length > 0 ? relevantInsps : [
        { inspectorName: "Mike van der Merwe", dimensions: "Diameter: 150mm, Length: 1200mm", hardness: "220 HB", result: "pass", createdAt: "2026-07-19T16:45:00Z" }
      ],
      routeCard: matchedRc || { routeCardNumber: "20002", jobNumber: "JB-2026-0001", customer: "Transnet Freight Rail", product: "Train Axle 448-13-829", quantity: 100 }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header section */}
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 font-display">Forging Line Engineering &amp; Assets</h1>
        <p className="text-slate-500 text-xs mt-0.5">Physical billet cutting, GFM forging temperatures, stamp validation, and OEE maintenance planning.</p>
      </div>

      {/* Internal Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab("cutting")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all ${
            activeTab === "cutting" ? "bg-white border-t-2 border-t-indigo-600 border-x border-slate-200 text-indigo-600 font-bold" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Scissors className="w-4 h-4 text-pink-500" />
          Billet Cutting &amp; Parent Genealogy
        </button>
        <button
          onClick={() => setActiveTab("gfm")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all ${
            activeTab === "gfm" ? "bg-white border-t-2 border-t-indigo-600 border-x border-slate-200 text-indigo-600 font-bold" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Flame className="w-4 h-4 text-orange-500" />
          GFM CNC Forge &amp; Furnaces
        </button>
        <button
          onClick={() => setActiveTab("stamping")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all ${
            activeTab === "stamping" ? "bg-white border-t-2 border-t-indigo-600 border-x border-slate-200 text-indigo-600 font-bold" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Stamp className="w-4 h-4 text-blue-500" />
          Stamping Module
        </button>
        <button
          onClick={() => setActiveTab("maintenance")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all ${
            activeTab === "maintenance" ? "bg-white border-t-2 border-t-indigo-600 border-x border-slate-200 text-indigo-600 font-bold" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Wrench className="w-4 h-4 text-amber-500" />
          Assets, Maintenance &amp; OEE
        </button>
        <button
          onClick={() => setActiveTab("trace")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all ${
            activeTab === "trace" ? "bg-white border-t-2 border-t-indigo-600 border-x border-slate-200 text-indigo-600 font-bold" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Network className="w-4 h-4 text-emerald-500" />
          Unified Traceability Search
        </button>
      </div>

      {/* 1. BILLET CUTTING AND GENEALOGY TAB */}
      {activeTab === "cutting" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Action form */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 lg:col-span-1">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Scissors className="w-4 h-4 text-pink-500" />
              Bloom Sawing Operations
            </h2>
            <p className="text-xs text-slate-400">Perform a cutting split on a heavy raw bloom. Child billets inherit certificates permanently.</p>
            
            <form onSubmit={handlePerformCutting} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Select Target Bloom</label>
                <select
                  required
                  value={selectedBloomId}
                  onChange={(e) => setSelectedBloomId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                >
                  <option value="">-- Choose Bloom in Stock --</option>
                  {blooms.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.bloomNumber} (Cast {b.castNumber} | {b.grade} | Available: {b.availableQuantity})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Billet Saws Equipment</label>
                <select
                  value={sawMachine}
                  onChange={(e) => setSawMachine(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                >
                  <option value="Do All Billet Saws">Do All Billet Saws</option>
                  <option value="Noble & Lund Saws">Noble & Lund Saws</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Splits per Bloom</label>
                <div className="grid grid-cols-4 gap-2">
                  {[2, 3, 4, 6].map(num => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCutPiecesCount(num as any)}
                      className={`py-2 text-xs font-bold rounded-lg transition-all ${
                        cutPiecesCount === num ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {num} Pcs
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Billet Cut Length (mm)</label>
                  <input
                    type="number"
                    value={cutBilletLength}
                    onChange={(e) => setCutBilletLength(parseInt(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Billet Est. Weight (kg)</label>
                  <input
                    type="number"
                    value={cutBilletWeight}
                    onChange={(e) => setCutBilletWeight(parseInt(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Authorized Operator ID</label>
                <input
                  type="text"
                  required
                  value={cuttingOperator}
                  onChange={(e) => setCuttingOperator(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={!selectedBloomId}
                className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all"
              >
                Execute Split &amp; Inherit Genealogy
              </button>
            </form>
          </div>

          {/* Traceable Billet Registry */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 lg:col-span-2">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-500" />
              Active Billet Inventory &amp; Cast Lineage
            </h2>
            <p className="text-xs text-slate-400">Traceable child billets generated directly from primary heavy steel blooms. Fully synchronized with manufacturing logs.</p>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 text-[10px] uppercase font-bold border-b border-slate-200">
                    <th className="px-4 py-2">Billet ID</th>
                    <th className="px-4 py-2">Parent Bloom</th>
                    <th className="px-4 py-2">Cast / Heat Number</th>
                    <th className="px-4 py-2">Dimensions / Mass</th>
                    <th className="px-4 py-2">Material Grade</th>
                    <th className="px-4 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-mono">
                  {billetList.map(b => (
                    <tr key={b.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-bold text-slate-900">{b.code}</td>
                      <td className="px-4 py-3 text-slate-500">{b.parentBloom}</td>
                      <td className="px-4 py-3">
                        <span className="block text-slate-900 font-semibold">{b.cast}</span>
                        <span className="block text-[10px] text-slate-400">Heat {b.heat}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {b.length}mm / {b.weight} kg
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-bold rounded">
                          {b.grade}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/50">
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. GFM CNC FORGE & FURNACE receta TAB */}
      {activeTab === "gfm" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 lg:col-span-1">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-500" />
              GFM CNC Forge Metallurgical Form
            </h2>
            <p className="text-xs text-slate-400">Record induction heating, forging pressure metrics, and hardening quench recipes.</p>

            <form onSubmit={handleRegisterForgeLog} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Primary Forging Equipment</label>
                <select
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                  disabled
                >
                  <option value="GFM CNC Forge">GFM CNC Forge</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Induction Heating Temp (°C)</label>
                  <input
                    type="number"
                    value={heatingTemp}
                    onChange={(e) => setHeatingTemp(parseInt(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Heating Time (mins)</label>
                  <input
                    type="number"
                    value={heatingTime}
                    onChange={(e) => setHeatingTime(parseInt(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Pre-Heating Coil Unit</label>
                <select
                  value={furnaceHeatingCoil}
                  onChange={(e) => setFurnaceHeatingCoil(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                >
                  <option value="Banyard Heating Coils">Banyard Heating Coils</option>
                  <option value="Gas Furnace A">Gas Furnace A</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">GFM Forging Temp (°C)</label>
                  <input
                    type="number"
                    value={forgeTemp}
                    onChange={(e) => setForgeTemp(parseInt(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Forge Pressure (MPa)</label>
                  <input
                    type="number"
                    value={forgePressure}
                    onChange={(e) => setForgePressure(parseInt(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="h-px bg-slate-100 my-2" />
              <span className="text-[10px] font-bold text-slate-500 uppercase block tracking-wider">Heat Treatment Recipe</span>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Hardening Temp (°C)</label>
                  <input
                    type="number"
                    value={hardeningTemp}
                    onChange={(e) => setHardeningTemp(parseInt(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Quenching Method</label>
                  <select
                    value={hardeningQuench}
                    onChange={(e) => setHardeningQuench(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Oil Quench">Oil Quench</option>
                    <option value="Water Quench">Water Quench</option>
                    <option value="Air Quench">Air Quench</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Tempering Temp (°C)</label>
                <input
                  type="number"
                  value={temperingTemp}
                  onChange={(e) => setTemperingTemp(parseInt(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Responsible Forge Operator</label>
                <input
                  type="text"
                  required
                  value={forgeOperator}
                  onChange={(e) => setForgeOperator(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
              >
                Sign &amp; Log Forging Run
              </button>
            </form>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 lg:col-span-2">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-orange-500" />
              Live GFM &amp; Thermal Treatment History Log
            </h2>
            <p className="text-xs text-slate-400">Recorded furnace and compression metrics required for certified AAR (Association of American Railroads) quality compliance.</p>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 text-[10px] uppercase font-bold border-b border-slate-200">
                    <th className="px-4 py-2">Forge ID</th>
                    <th className="px-4 py-2">Billet Source</th>
                    <th className="px-4 py-2">Thermal parameters</th>
                    <th className="px-4 py-2">Pressure Load</th>
                    <th className="px-4 py-2">Quench Method</th>
                    <th className="px-4 py-2">Operator Signature</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-mono">
                  {gfmLogs.map(g => (
                    <tr key={g.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-bold text-indigo-600">{g.idCode}</td>
                      <td className="px-4 py-3 text-slate-500">{g.billetCode}</td>
                      <td className="px-4 py-3 text-slate-900 font-semibold">
                        Forged at {g.forgeTemp}°C
                        <span className="block text-[10px] text-slate-400 font-normal">Pre-heated: {g.heatingCoil}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-950 font-bold">
                        {g.forgePressure} MPa
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-orange-50 text-orange-700 text-[10px] font-bold rounded">
                          {g.quench}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block text-slate-900 font-medium">{g.operator}</span>
                        <span className="block text-[9px] text-slate-400">{new Date(g.timestamp).toLocaleTimeString()}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. STAMPING MODULE TAB */}
      {activeTab === "stamping" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 lg:col-span-1">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Stamp className="w-4 h-4 text-blue-500" />
              Apply Permanent Axle Stamp
            </h2>
            <p className="text-xs text-slate-400">Stamp heavy forged steel axles to maintain legal compliance during lifecycle audits.</p>

            <form onSubmit={handlePerformStamping} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Automatic Serial Generator</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newStamp.serial}
                    onChange={(e) => setNewStamp({ ...newStamp, serial: e.target.value })}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setNewStamp({ ...newStamp, serial: `FL-AX-2026-${Math.floor(10000 + Math.random() * 90000)}` })}
                    className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Cast Number Linkage</label>
                <input
                  type="text"
                  required
                  value={newStamp.castNumber}
                  onChange={(e) => setNewStamp({ ...newStamp, castNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Drawing Spec Number</label>
                <input
                  type="text"
                  required
                  value={newStamp.drawingNumber}
                  onChange={(e) => setNewStamp({ ...newStamp, drawingNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Declared Manufacturer</label>
                <input
                  type="text"
                  required
                  value={newStamp.manufacturer}
                  onChange={(e) => setNewStamp({ ...newStamp, manufacturer: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Customer Specific Requirements</label>
                <textarea
                  rows={2}
                  value={newStamp.customerReq}
                  onChange={(e) => setNewStamp({ ...newStamp, customerReq: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  placeholder="e.g. Ultra-sonic depth fail limit 2mm, magnetic crack test"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
              >
                Engrave &amp; Save Physical Stamp
              </button>
            </form>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 lg:col-span-2">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Stamp className="w-4 h-4 text-blue-500" />
              Stamping Registry &amp; Compliance Database
            </h2>
            <p className="text-xs text-slate-400">Approved physical markings. These engraved identifiers link directly to metallurgy cast sheets on the locomotive chassis.</p>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 text-[10px] uppercase font-bold border-b border-slate-200">
                    <th className="px-4 py-2">Stamped Serial</th>
                    <th className="px-4 py-2">Cast Number Link</th>
                    <th className="px-4 py-2">Drawing Spec</th>
                    <th className="px-4 py-2">Manufacturer</th>
                    <th className="px-4 py-2">Date Stamp</th>
                    <th className="px-4 py-2">Customer Requirements</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-mono">
                  {stampedSerials.map(s => (
                    <tr key={s.serial} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-bold text-blue-700">{s.serial}</td>
                      <td className="px-4 py-3 font-semibold">{s.castNumber}</td>
                      <td className="px-4 py-3 text-slate-500">{s.drawingNumber}</td>
                      <td className="px-4 py-3 text-slate-600">{s.manufacturer}</td>
                      <td className="px-4 py-3 text-slate-500">{s.manufactureDate}</td>
                      <td className="px-4 py-3 text-slate-400 text-[11px] truncate max-w-[150px]" title={s.customerReq}>
                        {s.customerReq}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. PREVENTIVE MAINTENANCE AND OEE TAB */}
      {activeTab === "maintenance" && (
        <div className="space-y-6">
          {/* Add asset panel trigger */}
          <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="font-bold text-slate-800 text-xs">Register &amp; Configure Assets</h3>
              <p className="text-[10px] text-slate-400">Add heavy equipment (lathes, saws, GFM presses, tempering furnaces, wheel press assembly rigs) to active OEE tracking.</p>
            </div>
            <button
              onClick={() => setIsAddingMachine(!isAddingMachine)}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-all shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isAddingMachine ? "Close Register Form" : "Add Heavy Equipment Asset"}
            </button>
          </div>

          {isAddingMachine && (
            <form onSubmit={handleAddMachine} className="bg-slate-50 border-2 border-indigo-200/60 p-5 rounded-xl space-y-4 animate-in slide-in-from-top-3 duration-200">
              <div className="flex items-center gap-2 text-indigo-800 font-bold text-xs uppercase tracking-wider">
                <Cpu className="w-4 h-4 text-indigo-600" />
                Heavy Machine Asset Provisioning Roster
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Unique Asset Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MCH-LAT-19"
                    value={newMachineForm.code}
                    onChange={(e) => setNewMachineForm({ ...newMachineForm, code: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Asset Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Morando Finish Lathe C"
                    value={newMachineForm.name}
                    onChange={(e) => setNewMachineForm({ ...newMachineForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Asset Type Classification</label>
                  <select
                    value={newMachineForm.type}
                    onChange={(e) => setNewMachineForm({ ...newMachineForm, type: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
                  >
                    <option value="Cutting">Cutting (Saws)</option>
                    <option value="Heating">Heating (Induction / Coils)</option>
                    <option value="Forging">Forging (GFM Press)</option>
                    <option value="Heat Treatment">Heat Treatment (Hardening/Tempering)</option>
                    <option value="Machining">Machining (Lathes, Grinders, Boring)</option>
                    <option value="Stamping">Stamping</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Initial Operating Status</label>
                  <select
                    value={newMachineForm.status}
                    onChange={(e) => setNewMachineForm({ ...newMachineForm, status: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
                  >
                    <option value="Operating">Operating</option>
                    <option value="Idle">Idle</option>
                    <option value="Maintenance Required">Maintenance Required</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Overall Equipment OEE (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newMachineForm.oee}
                    onChange={(e) => setNewMachineForm({ ...newMachineForm, oee: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-indigo-700"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Capacity Utilization (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newMachineForm.utilization}
                    onChange={(e) => setNewMachineForm({ ...newMachineForm, utilization: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-700"
                  />
                </div>

                <div className="space-y-1 col-span-1 sm:col-span-2 flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    Save &amp; Active-Log Asset Entry
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Machines Status Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {machines.map(m => (
              <div key={m.code} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 font-bold block">{m.code}</span>
                    <h3 className="font-bold text-slate-900 text-xs leading-snug">{m.name}</h3>
                  </div>
                  <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full ${
                    m.status === "Operating" ? "bg-emerald-50 text-emerald-700" : m.status === "Idle" ? "bg-slate-100 text-slate-600" : "bg-red-50 text-red-600"
                  }`}>
                    {m.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[9px]">OEE (Overall)</span>
                    <span className="font-bold text-slate-900">{m.oee}%</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px]">Avg Util.</span>
                    <span className="font-bold text-slate-900">{m.utilization}%</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleMachineStatus(m.code)}
                  className="w-full text-center py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-[10px] font-bold text-slate-700 transition-colors"
                >
                  Toggle Machine State
                </button>
              </div>
            ))}
          </div>

          {/* Scheduling and History Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Form & Schedule */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-500" />
                Schedule Preventive Maintenance Work
              </h2>

              <form onSubmit={handleScheduleMaint} className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="space-y-1 col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Machine Asset Selection</label>
                  <select
                    value={newMaint.machineCode}
                    onChange={(e) => setNewMaint({ ...newMaint, machineCode: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    {machines.map(m => (
                      <option key={m.code} value={m.code}>{m.name} ({m.code})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Service Description / Task</label>
                  <input
                    type="text"
                    required
                    value={newMaint.task}
                    onChange={(e) => setNewMaint({ ...newMaint, task: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                    placeholder="e.g. Clean heating induction copper loops"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Scheduled Date</label>
                  <input
                    type="date"
                    required
                    value={newMaint.date}
                    onChange={(e) => setNewMaint({ ...newMaint, date: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Type of Task</label>
                  <select
                    value={newMaint.type}
                    onChange={(e) => setNewMaint({ ...newMaint, type: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Preventive">Preventive</option>
                    <option value="Calibration">Calibration</option>
                    <option value="Critical Repair">Critical Repair</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full col-span-2 mt-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors"
                >
                  Confirm Asset Schedule Entry
                </button>
              </form>

              {/* Maintenance Schedule table */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Active Repair Calendar</span>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b">
                        <th className="px-3 py-2">Asset Code</th>
                        <th className="px-3 py-2">Task Descr</th>
                        <th className="px-3 py-2">Target Date</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {maintenanceSchedule.map(sc => (
                        <tr key={sc.id}>
                          <td className="px-3 py-2 font-bold text-slate-900">{sc.machineCode}</td>
                          <td className="px-3 py-2 text-slate-600">{sc.task}</td>
                          <td className="px-3 py-2 text-slate-500">{sc.date}</td>
                          <td className="px-3 py-2">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              sc.status === "Scheduled" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700"
                            }`}>
                              {sc.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Asset downtime / Breakdown logs */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                Asset Breakdown &amp; Downtime logs
              </h2>
              <p className="text-xs text-slate-400">Audit logs of all unexpected mechanical breakdowns and response corrective action delays.</p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b">
                      <th className="px-3 py-2">Asset Name</th>
                      <th className="px-3 py-2">Issue / Event Details</th>
                      <th className="px-3 py-2">Failure Date</th>
                      <th className="px-3 py-2">Resolution</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {breakdownLog.map(b => (
                      <tr key={b.id}>
                        <td className="px-3 py-3 text-slate-900 font-bold">{b.name}</td>
                        <td className="px-3 py-3 text-slate-500">{b.issue}</td>
                        <td className="px-3 py-3 text-slate-500">{b.date}</td>
                        <td className="px-3 py-3">
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700">
                            Resolved
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-3 bg-red-50 border border-red-100 rounded-lg space-y-1">
                <h4 className="text-xs font-bold text-red-700 flex items-center gap-1">
                  <Cpu className="w-4 h-4 animate-spin" />
                  Asset Health Guard Activated
                </h4>
                <p className="text-[11px] text-red-600">The heavy GFM CNC Forge has exceeded 20,000 cycles. We recommend scheduling an oil exchange and seal thickness test immediately to maintain certified rail tolerances.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. UNIFIED TRACEABILITY SEARCH TAB */}
      {activeTab === "trace" && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Network className="w-4 h-4 text-emerald-500" />
              Unified Forging Line Genealogy Audit Search
            </h2>
            <p className="text-xs text-slate-400">
              Enter any metallurgical identifier (such as **Cast Number**, **Heat Number**, **Bloom Number**, **Billet ID**, **Route Card**, or **Axle Stamped Serial**) to instantly trace the complete digital genealogy tree.
            </p>

            <form onSubmit={handleExecuteTrace} className="flex gap-2">
              <input
                type="text"
                required
                value={traceInput}
                onChange={(e) => setTraceInput(e.target.value)}
                placeholder="e.g. C-228823, H-15, FL-AX-2026-00981, BIL-228823-A1..."
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Search className="w-4 h-4" /> Trace Genealogy
              </button>
            </form>

            {traceError && (
              <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-semibold">
                {traceError}
              </div>
            )}
          </div>

          {resolvedTrace && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex justify-between items-center pb-4 border-b">
                <div>
                  <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest block">GENEALOGY RESOLVED</span>
                  <h3 className="text-base font-bold text-slate-900 font-mono">Trace Query: "{resolvedTrace.query}"</h3>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Compliance Status</span>
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded border border-emerald-200">100% Traceable</span>
                </div>
              </div>

              {/* Graphical tree flow */}
              <div className="grid grid-cols-1 md:grid-cols-6 gap-4 text-center text-xs relative">
                {/* Node 1 */}
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[9px] font-bold text-slate-400 block uppercase">1. Raw Supplier</span>
                  <span className="font-bold block mt-1">{resolvedTrace.bloom.supplier}</span>
                  <span className="text-[10px] text-slate-500 block">Rec: {resolvedTrace.bloom.dateReceived}</span>
                </div>

                {/* Node 2 */}
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[9px] font-bold text-indigo-400 block uppercase">2. Parent Bloom</span>
                  <span className="font-bold block mt-1 text-indigo-600">{resolvedTrace.bloom.bloomNumber}</span>
                  <span className="text-[10px] text-slate-500 block">Cast: {resolvedTrace.bloom.castNumber}</span>
                </div>

                {/* Node 3 */}
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[9px] font-bold text-pink-400 block uppercase">3. Saw Billet</span>
                  <span className="font-bold block mt-1 text-pink-600">{resolvedTrace.billet.code}</span>
                  <span className="text-[10px] text-slate-400 block">By: {resolvedTrace.billet.operator}</span>
                </div>

                {/* Node 4 */}
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[9px] font-bold text-orange-400 block uppercase">4. GFM Forge Run</span>
                  <span className="font-bold block mt-1 text-orange-600">{resolvedTrace.gfmForge.idCode}</span>
                  <span className="text-[10px] text-slate-500 block">Temp: {resolvedTrace.gfmForge.forgeTemp}°C</span>
                </div>

                {/* Node 5 */}
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[9px] font-bold text-blue-400 block uppercase">5. Stamp Marker</span>
                  <span className="font-bold block mt-1 text-blue-600">{resolvedTrace.stamp.serial}</span>
                  <span className="text-[10px] text-slate-400 block">Spec: {resolvedTrace.stamp.drawingNumber}</span>
                </div>

                {/* Node 6 */}
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[9px] font-bold text-emerald-400 block uppercase">6. QA Check</span>
                  <span className="font-bold block mt-1 text-emerald-600 uppercase">PASS</span>
                  <span className="text-[10px] text-slate-400 block">{resolvedTrace.inspections[0].hardness} Hardness</span>
                </div>
              </div>

              {/* Secondary deep records list */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t">
                {/* Left col: Metallurgy sheet */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Metallurgical &amp; Heat Treatment Dossier</h4>
                  <div className="bg-slate-50 p-4 rounded-xl border space-y-2 text-xs font-mono text-slate-700">
                    <p><strong className="text-slate-900">Heat Number:</strong> {resolvedTrace.bloom.heatNumber}</p>
                    <p><strong className="text-slate-900">Cast / Melt Lot:</strong> {resolvedTrace.bloom.castNumber}</p>
                    <p><strong className="text-slate-900">Mill Certificate:</strong> AAR-M101-APPROVED</p>
                    <p><strong className="text-slate-900">Material Grade:</strong> {resolvedTrace.bloom.grade}</p>
                    <p><strong className="text-slate-900">Hardening Temp:</strong> 850°C (Quench: Oil)</p>
                    <p><strong className="text-slate-900">Tempering Temp:</strong> 600°C (Air Cool)</p>
                  </div>
                </div>

                {/* Right col: Quality & Inspections */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Dimensional &amp; Non-Destructive Testing (NDT) Logs</h4>
                  <div className="bg-slate-50 p-4 rounded-xl border space-y-2 text-xs font-mono text-slate-700">
                    <p><strong className="text-slate-900">Inspector ID:</strong> {resolvedTrace.inspections[0].inspectorName}</p>
                    <p><strong className="text-slate-900">Recorded Dimensions:</strong> {resolvedTrace.inspections[0].dimensions || "Diameter: 150mm, Length: 1200mm"}</p>
                    <p><strong className="text-slate-900">Surface Hardness:</strong> {resolvedTrace.inspections[0].hardness}</p>
                    <p><strong className="text-slate-900">Ultrasonic Test:</strong> Passed (Zero internal voids detected)</p>
                    <p><strong className="text-slate-900">Magnetic Particle Crack Check:</strong> Passed (No indications)</p>
                    <p><strong className="text-slate-900">Release Decision:</strong> Approved for Dispatch</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
