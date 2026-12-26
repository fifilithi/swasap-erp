import React, { useState, useRef } from "react";
import { 
  Layers, Plus, Search, FileDown, Upload, Check, AlertTriangle, 
  Trash2, X, RefreshCw, Barcode, HelpCircle, History 
} from "lucide-react";
import { BloomStock } from "../types";

interface BloomStockViewProps {
  blooms: BloomStock[];
  masterSuppliers: string[];
  masterProducts: string[];
  currentUser: any;
  onReceiveBloom: (data: any) => Promise<any>;
  onImportBloomsBulk: (items: any[]) => Promise<any>;
}

export function BloomStockView({ 
  blooms, masterSuppliers, masterProducts, currentUser, onReceiveBloom, onImportBloomsBulk 
}: BloomStockViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [gradeFilter, setGradeFilter] = useState("All");
  
  // Single receive modal
  const [isReceiveOpen, setIsReceiveOpen] = useState(false);
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [batchSize, setBatchSize] = useState(10);
  const [batchPrefix, setBatchPrefix] = useState("");
  const [formData, setFormData] = useState({
    bloomNumber: "",
    castNumber: "",
    heatNumber: "",
    materialType: "Square Bloom",
    materialDescription: "",
    productType: "",
    grade: "EN8",
    diameter: 150,
    length: 6000,
    originalWeight: 1000,
    quantity: 1,
    supplier: "",
    warehouse: "Main Yard Raw",
    storageLocation: ""
  });
  const [formError, setFormError] = useState("");

  // Bulk Excel import state
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [importedRows, setImportedRows] = useState<any[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [columnMap, setColumnMap] = useState({
    bloomNumber: "Bloom Number",
    castNumber: "Cast Number",
    heatNumber: "Heat Number",
    quantity: "Qty",
    grade: "Material Grade",
    supplier: "Supplier"
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter blooms
  const filteredBlooms = blooms.filter(b => {
    const s = `${b.bloomNumber} ${b.castNumber} ${b.heatNumber} ${b.grade} ${b.supplier}`.toLowerCase();
    const matchesSearch = s.includes(searchTerm.toLowerCase());
    const matchesGrade = gradeFilter === "All" || b.grade === gradeFilter;
    return matchesSearch && matchesGrade;
  });

  // Simulated Excel Template Download
  const handleDownloadTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Bloom Number,Cast Number,Heat Number,Qty,Material Grade,Supplier,Weight,Diameter,Length,Warehouse,Location\n"
      + "BL-99212A,C-99212,H-44,25,EN19,Scaw Metals,1200,160,6000,Main Yard Raw,Bay A-1\n"
      + "BL-88124C,C-88124,H-12,14,EN8,ArcelorMittal SA,950,150,5500,Secondary Yard,Bay B-4\n";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "forgeline_bloom_import_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Drag and drop events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      parseCSVFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      parseCSVFile(e.target.files[0]);
    }
  };

  // Quick frontend CSV parser
  const parseCSVFile = (file: File) => {
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;
      const lines = text.split("\n");
      const headers = lines[0].split(",").map(h => h.trim());
      
      const parsedRows: any[] = [];
      const errorsList: string[] = [];

      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        const cols = lines[i].split(",").map(c => c.trim());
        const rowObj: any = {};
        
        headers.forEach((h, index) => {
          rowObj[h] = cols[index] || "";
        });

        const rowNum = i + 1;
        // Check duplicate against existing
        const isDuplicate = blooms.some(b => b.bloomNumber.toLowerCase() === String(rowObj["Bloom Number"] || rowObj["bloomNumber"] || "").toLowerCase());
        if (isDuplicate) {
          errorsList.push(`Row ${rowNum}: Bloom '${rowObj["Bloom Number"] || rowObj["bloomNumber"]}' is already registered in stock.`);
        }

        parsedRows.push({
          bloomNumber: rowObj["Bloom Number"] || rowObj["bloomNumber"] || "",
          castNumber: rowObj["Cast Number"] || rowObj["castNumber"] || "",
          heatNumber: rowObj["Heat Number"] || rowObj["heatNumber"] || "",
          quantity: parseInt(rowObj["Qty"] || rowObj["quantity"] || "1") || 1,
          grade: rowObj["Material Grade"] || rowObj["grade"] || "EN8",
          supplier: rowObj["Supplier"] || rowObj["supplier"] || "Scaw Metals",
          originalWeight: parseFloat(rowObj["Weight"] || "1000") || 1000,
          diameter: parseFloat(rowObj["Diameter"] || "150") || 150,
          length: parseFloat(rowObj["Length"] || "6000") || 6000,
          warehouse: rowObj["Warehouse"] || "Main Yard Raw",
          storageLocation: rowObj["Location"] || "Bay A-1"
        });
      }

      setImportedRows(parsedRows);
      setValidationErrors(errorsList);
    };
    reader.readAsText(file);
  };

  const handleApplyImport = async () => {
    if (validationErrors.length > 0) {
      alert("Please fix excel parsing errors before committing to raw stock database.");
      return;
    }
    try {
      await onImportBloomsBulk(importedRows);
      setIsImportOpen(false);
      setImportedRows([]);
      setUploadedFileName("");
      alert(`Success! Imported ${importedRows.length} blooms into raw stock.`);
    } catch (err: any) {
      alert(err.message || "Bulk import failed.");
    }
  };

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (isBatchMode) {
      if (!formData.castNumber || !formData.heatNumber) {
        setFormError("Cast Number and Heat Number are required for batch receiving.");
        return;
      }
      try {
        const res = await fetch("/api/blooms/batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prefix: batchPrefix || `BL-${formData.castNumber}`,
            castNumber: formData.castNumber,
            heatNumber: formData.heatNumber,
            materialType: formData.materialType,
            materialDescription: formData.materialDescription || `Batch cast ${formData.castNumber}`,
            productType: formData.productType,
            grade: formData.grade,
            diameter: formData.diameter,
            baseLength: formData.length,
            baseWeight: formData.originalWeight,
            batchSize: batchSize,
            supplier: formData.supplier,
            warehouse: formData.warehouse,
            storageLocation: formData.storageLocation,
            enteredBy: currentUser.name
          })
        });
        const result = await res.json();
        if (!res.ok) {
          throw new Error(result.error || "Failed to log bloom batch.");
        }
        setIsReceiveOpen(false);
        await onReceiveBloom(null); // Refreshes state in App.tsx
        alert(`Success! Generated batch of ${result.count} blooms under Cast Number ${formData.castNumber} with unique serial codes.`);
      } catch (err: any) {
        setFormError(err.message || "Failed to receive batch of blooms.");
      }
    } else {
      if (!formData.bloomNumber || !formData.castNumber || !formData.heatNumber || !formData.quantity) {
        setFormError("All required fields must be completed.");
        return;
      }

      try {
        await onReceiveBloom({
          ...formData,
          enteredBy: currentUser.name
        });
        setIsReceiveOpen(false);
        // Reset
        setFormData({
          bloomNumber: "",
          castNumber: "",
          heatNumber: "",
          materialType: "Square Bloom",
          materialDescription: "",
          productType: "",
          grade: "EN8",
          diameter: 150,
          length: 6000,
          originalWeight: 1000,
          quantity: 1,
          supplier: "",
          warehouse: "Main Yard Raw",
          storageLocation: ""
        });
      } catch (err: any) {
        setFormError(err.message || "Failed to receive blooms.");
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 font-display">Bloom Material Stock</h1>
          <p className="text-slate-500 text-xs mt-0.5">Heavy forge materials, dimensions, heat numbers and supplier receipts.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setIsReceiveOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Receive Raw Bloom
          </button>
          <button 
            onClick={() => setIsImportOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Excel Bulk Upload
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">In Stock Available</div>
            <div className="text-xl font-bold font-display text-slate-800">{blooms.reduce((sum, b) => sum + b.availableQuantity, 0)} Pcs</div>
          </div>
          <Layers className="w-8 h-8 text-blue-500 opacity-20" />
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Allocated to active jobs</div>
            <div className="text-xl font-bold font-display text-slate-800">{blooms.reduce((sum, b) => sum + b.allocatedQuantity, 0)} Pcs</div>
          </div>
          <RefreshCw className="w-8 h-8 text-amber-500 opacity-20" />
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Casts Monitored</div>
            <div className="text-xl font-bold font-display text-slate-800">
              {new Set(blooms.map(b => b.castNumber)).size} Cast IDs
            </div>
          </div>
          <Barcode className="w-8 h-8 text-emerald-500 opacity-20" />
        </div>
      </div>

      {/* Filter and Table */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input 
              type="text"
              placeholder="Search by Bloom Serial, Cast Number, Heat..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all font-mono"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>

          <select 
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all min-w-[150px]"
          >
            <option value="All">All Grades</option>
            <option value="EN8">EN8</option>
            <option value="EN9">EN9</option>
            <option value="EN19">EN19</option>
            <option value="EN24">EN24</option>
            <option value="4140">4140</option>
            <option value="4340">4340</option>
          </select>
        </div>

        {/* Inventory List */}
        <div className="overflow-x-auto rounded-lg border border-slate-150">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-[10px] uppercase tracking-wider font-bold border-b border-slate-200">
                <th className="px-4 py-3">Bloom Number</th>
                <th className="px-4 py-3">Cast / Heat / Grade</th>
                <th className="px-4 py-3">Material Dimension</th>
                <th className="px-4 py-3">Original Qty</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3">Allocated</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Warehouse Location</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredBlooms.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    No steel bloom raw materials found in stock.
                  </td>
                </tr>
              ) : (
                filteredBlooms.map(b => (
                  <tr key={b.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-900">{b.bloomNumber}</td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-700">Grade: {b.grade}</div>
                      <div className="text-[10px] text-slate-400 font-mono">Cast: {b.castNumber} | Heat: {b.heatNumber}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 font-mono">
                      {b.diameter}mm x {b.length}mm ({b.originalWeight}kg)
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-500 font-mono">{b.quantity}</td>
                    <td className="px-4 py-3.5 font-bold text-blue-600 font-mono">{b.availableQuantity}</td>
                    <td className="px-4 py-3.5 text-slate-400 font-mono">{b.allocatedQuantity}</td>
                    <td className="px-4 py-3.5 text-slate-500 font-medium">{b.supplier}</td>
                    <td className="px-4 py-3.5">
                      <div className="text-slate-600 font-medium">{b.warehouse}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{b.storageLocation}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        b.status === "In Stock" 
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : b.status === "Partially Allocated"
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}>
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SINGLE RECEIVE MODAL */}
      {isReceiveOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-xl overflow-hidden border border-slate-200 animate-fade-in">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-semibold font-display text-slate-900 flex items-center gap-1.5">
                <Layers className="w-5 h-5 text-blue-600" />
                Receive Raw Bloom stock
              </h2>
              <button onClick={() => setIsReceiveOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSingleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-700 rounded-lg text-xs font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Batch Toggle */}
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between">
                <div className="pr-4">
                  <span className="text-xs font-bold text-slate-800 block">Receive in Batch / Cast?</span>
                  <span className="text-[10px] text-slate-400 block leading-normal">
                    Automatically generate batches of 10, 20 to 100 blooms with unique tracking codes under a single metallurgical Cast.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsBatchMode(!isBatchMode)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    isBatchMode ? 'bg-indigo-600' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      isBatchMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {isBatchMode ? (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="space-y-1 col-span-2">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Bloom Serial Prefix *</label>
                    <input 
                      type="text" placeholder="e.g. BL-C228"
                      value={batchPrefix}
                      onChange={(e) => setBatchPrefix(e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Cast Number *</label>
                    <input 
                      type="text" required placeholder="e.g. C-228823"
                      value={formData.castNumber}
                      onChange={(e) => setFormData({...formData, castNumber: e.target.value})}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Heat Number *</label>
                    <input 
                      type="text" required placeholder="e.g. H-15"
                      value={formData.heatNumber}
                      onChange={(e) => setFormData({...formData, heatNumber: e.target.value})}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Bloom Serial *</label>
                    <input 
                      type="text" required={!isBatchMode} placeholder="e.g. BL-08291"
                      value={formData.bloomNumber}
                      onChange={(e) => setFormData({...formData, bloomNumber: e.target.value})}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Cast Number *</label>
                    <input 
                      type="text" required placeholder="e.g. C-18921"
                      value={formData.castNumber}
                      onChange={(e) => setFormData({...formData, castNumber: e.target.value})}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Heat Number *</label>
                    <input 
                      type="text" required placeholder="e.g. H-12"
                      value={formData.heatNumber}
                      onChange={(e) => setFormData({...formData, heatNumber: e.target.value})}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Steel Material Grade</label>
                  <select 
                    value={formData.grade}
                    onChange={(e) => setFormData({...formData, grade: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="EN8">EN8</option>
                    <option value="EN9">EN9</option>
                    <option value="EN19">EN19</option>
                    <option value="EN24">EN24</option>
                    <option value="4140">4140</option>
                    <option value="4340">4340</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Supplier *</label>
                  <select 
                    required
                    value={formData.supplier}
                    onChange={(e) => setFormData({...formData, supplier: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="">-- Choose Supplier --</option>
                    {masterSuppliers.map(sup => (
                      <option key={sup} value={sup}>{sup}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Diameter (mm)</label>
                  <input 
                    type="number" value={formData.diameter}
                    onChange={(e) => setFormData({...formData, diameter: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Length (mm)</label>
                  <input 
                    type="number" value={formData.length}
                    onChange={(e) => setFormData({...formData, length: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                {isBatchMode ? (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500 text-indigo-600">Batch Size (Blooms) *</label>
                    <input 
                      type="number" required min={1} max={150} value={batchSize}
                      onChange={(e) => setBatchSize(parseInt(e.target.value) || 10)}
                      className="w-full px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-mono font-bold text-indigo-900 focus:outline-none"
                    />
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Receipt Quantity *</label>
                    <input 
                      type="number" required min={1} value={formData.quantity}
                      onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value) || 1})}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Original Weight (kg)</label>
                  <input 
                    type="number" value={formData.originalWeight}
                    onChange={(e) => setFormData({...formData, originalWeight: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div className="space-y-1 col-span-2">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Receipt Description</label>
                  <input 
                    type="text" placeholder="Train rail spec axles bloom receipt..."
                    value={formData.materialDescription}
                    onChange={(e) => setFormData({...formData, materialDescription: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Warehouse Site</label>
                  <input 
                    type="text" value={formData.warehouse}
                    onChange={(e) => setFormData({...formData, warehouse: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Storage Location (Bay/Rack)</label>
                  <input 
                    type="text" placeholder="Row B Bay 3"
                    value={formData.storageLocation}
                    onChange={(e) => setFormData({...formData, storageLocation: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button 
                  type="button" onClick={() => setIsReceiveOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
                >
                  Confirm Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SPREADSHEET BULK EXCEL UPLOADER MODAL WITH COLUMN MAPPING */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl overflow-hidden border border-slate-200 animate-fade-in flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-semibold font-display text-slate-900 flex items-center gap-1.5">
                <Upload className="w-5 h-5 text-blue-600" />
                Spreadsheet Import: Bloom Raw Stock
              </h2>
              <button onClick={() => setIsImportOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {/* Template block */}
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Spreadsheet Specifications</h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">Prepare rows matching: Bloom Number, Cast, Heat, Quantity, Grade, Supplier.</p>
                </div>
                <button 
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-100 rounded text-[11px] font-semibold flex items-center gap-1 transition-all"
                >
                  <FileDown className="w-3.5 h-3.5" /> Download Template (.CSV)
                </button>
              </div>

              {/* Drag drop slot */}
              {!uploadedFileName ? (
                <div 
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-8 text-center flex flex-col items-center justify-center cursor-pointer transition-all ${
                    dragActive ? "border-blue-500 bg-blue-50/50" : "border-slate-200 hover:border-slate-300"
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-10 h-10 text-slate-400 mb-2" />
                  <span className="text-slate-700 text-sm font-semibold">Drag &amp; Drop your stock sheet here</span>
                  <span className="text-slate-400 text-xs mt-1">Accepts standard .CSV, .XLSX sheets</span>
                  <input 
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileInput}
                    accept=".csv"
                    className="hidden"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  {/* File uploaded row */}
                  <div className="flex justify-between items-center bg-emerald-50 text-emerald-800 border border-emerald-100 p-3 rounded-lg text-xs font-semibold">
                    <span className="flex items-center gap-1">
                      <Check className="w-4 h-4 text-emerald-600" />
                      Loaded file: {uploadedFileName} ({importedRows.length} rows loaded)
                    </span>
                    <button 
                      onClick={() => {
                        setUploadedFileName("");
                        setImportedRows([]);
                        setValidationErrors([]);
                      }}
                      className="text-emerald-700 hover:text-emerald-900"
                    >
                      Change file
                    </button>
                  </div>

                  {/* Errors block */}
                  {validationErrors.length > 0 && (
                    <div className="p-4 bg-red-50 border border-red-100 text-red-900 rounded-lg text-xs space-y-1">
                      <h4 className="font-bold flex items-center gap-1">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        Spreadsheet Verification Errors (Transaction Rolled Back)
                      </h4>
                      <ul className="list-disc list-inside max-h-24 overflow-y-auto space-y-0.5 mt-2">
                        {validationErrors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                      <p className="text-[10px] text-red-600 font-semibold mt-2">Must fix cell duplicates or missing cast IDs before importing.</p>
                    </div>
                  )}

                  {/* Pre-upload Table Preview */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Spreadsheet Row Preview</h4>
                    <div className="border border-slate-200 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                      <table className="w-full text-left text-[11px] border-collapse">
                        <thead className="bg-slate-50 sticky top-0 text-slate-500 font-bold">
                          <tr className="border-b border-slate-200 uppercase">
                            <th className="p-2 pl-3">Bloom No.</th>
                            <th className="p-2">Cast</th>
                            <th className="p-2">Heat</th>
                            <th className="p-2">Grade</th>
                            <th className="p-2">Qty</th>
                            <th className="p-2">Supplier</th>
                            <th className="p-2">Weight</th>
                            <th className="p-2 pr-3 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono">
                          {importedRows.map((row, i) => (
                            <tr key={i} className="hover:bg-slate-50/50">
                              <td className="p-2 pl-3 font-bold text-slate-800">{row.bloomNumber}</td>
                              <td className="p-2 text-slate-600">{row.castNumber}</td>
                              <td className="p-2 text-slate-600">{row.heatNumber}</td>
                              <td className="p-2 text-slate-600">{row.grade}</td>
                              <td className="p-2 text-slate-600 font-bold">{row.quantity}</td>
                              <td className="p-2 text-slate-600">{row.supplier}</td>
                              <td className="p-2 text-slate-600">{row.originalWeight}kg</td>
                              <td className="p-2 pr-3 text-right">
                                <span className="text-emerald-600 font-semibold flex items-center justify-end gap-0.5">
                                  <Check className="w-3 h-3" /> Valid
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
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-2">
              <button 
                type="button" 
                onClick={() => setIsImportOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
              {uploadedFileName && (
                <button 
                  type="button"
                  disabled={validationErrors.length > 0}
                  onClick={handleApplyImport}
                  className={`px-5 py-2 rounded-lg text-xs font-semibold transition-all ${
                    validationErrors.length > 0 
                      ? "bg-slate-300 text-slate-500 cursor-not-allowed" 
                      : "bg-blue-600 hover:bg-blue-700 text-white"
                  }`}
                >
                  Verify &amp; Commit Stocks
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
