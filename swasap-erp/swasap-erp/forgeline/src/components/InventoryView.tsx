import React, { useState, useRef } from "react";
import { 
  Package, Search, Plus, Upload, Check, AlertTriangle, 
  Trash2, X, FileDown, Layers, ShoppingBag 
} from "lucide-react";
import { InventoryItem } from "../types";

interface InventoryViewProps {
  inventory: InventoryItem[];
  masterSuppliers: string[];
  currentUser: any;
  onAddItem: (data: any) => Promise<any>;
  onImportInventoryBulk: (items: any[]) => Promise<any>;
}

export function InventoryView({ 
  inventory, masterSuppliers, currentUser, onAddItem, onImportInventoryBulk 
}: InventoryViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("All");

  // Single add item state
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    itemCode: "",
    productType: "Raw Material",
    stockQuantity: 10,
    warehouse: "Main Yard Raw",
    location: "",
    batchNumber: "",
    unitCost: 10,
    purchaseDate: "",
    supplier: ""
  });
  const [formError, setFormError] = useState("");

  // Bulk Import state
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [importedRows, setImportedRows] = useState<any[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter items
  const filteredItems = inventory.filter(item => {
    const s = `${item.itemCode} ${item.productType} ${item.warehouse} ${item.supplier}`.toLowerCase();
    const matchesSearch = s.includes(searchTerm.toLowerCase());
    const matchesWarehouse = warehouseFilter === "All" || item.warehouse === warehouseFilter;
    return matchesSearch && matchesWarehouse;
  });

  const handleDownloadTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Item Code,Product Type,Qty,Warehouse,Location,Batch Number,Unit Cost,Supplier\n"
      + "COMP-1082,Consumable,200,Main Yard Raw,Shelf C-2,B-998,15.50,Macsteel South Africa\n"
      + "AX-TRAIN-F,Finished Axle,50,Finished Axle Warehouse,Bay X-1,B-TRAIN,980.00,ForgingLine ERP Internal\n";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "forgeline_inventory_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploadedFileName(file.name);
      const reader = new FileReader();
      reader.onload = (el) => {
        const text = el.target?.result as string;
        if (!text) return;
        const lines = text.split("\n");
        const headers = lines[0].split(",").map(h => h.trim());
        
        const rows: any[] = [];
        const errors: string[] = [];

        for (let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue;
          const cols = lines[i].split(",").map(c => c.trim());
          const rowObj: any = {};
          headers.forEach((h, idx) => {
            rowObj[h] = cols[idx] || "";
          });

          const rowNum = i + 1;
          const qtyVal = parseInt(rowObj["Qty"] || rowObj["quantity"] || "0");
          if (!rowObj["Item Code"] && !rowObj["itemCode"]) {
            errors.push(`Row ${rowNum}: Item Code is a required column.`);
          }

          rows.push({
            itemCode: rowObj["Item Code"] || rowObj["itemCode"] || "",
            productType: rowObj["Product Type"] || rowObj["productType"] || "Consumable",
            stockQuantity: qtyVal,
            warehouse: rowObj["Warehouse"] || "Main Yard Raw",
            location: rowObj["Location"] || "",
            batchNumber: rowObj["Batch Number"] || rowObj["batchNumber"] || "B-Bulk",
            unitCost: parseFloat(rowObj["Unit Cost"] || "0") || 0,
            supplier: rowObj["Supplier"] || "Macsteel South Africa",
            purchaseDate: new Date().toISOString().slice(0, 10)
          });
        }

        setImportedRows(rows);
        setValidationErrors(errors);
      };
      reader.readAsText(file);
    }
  };

  const handleApplyImport = async () => {
    if (validationErrors.length > 0) return;
    try {
      await onImportInventoryBulk(importedRows);
      setIsImportOpen(false);
      setImportedRows([]);
      setUploadedFileName("");
      alert(`Success! Imported ${importedRows.length} inventory records.`);
    } catch (err: any) {
      alert(err.message || "Failed bulk inventory import.");
    }
  };

  const handleSubmitSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!formData.itemCode || !formData.supplier) {
      setFormError("Item code and Supplier are required.");
      return;
    }

    try {
      await onAddItem({
        ...formData,
        enteredBy: currentUser.name
      });
      setIsOpen(false);
      // Reset
      setFormData({
        itemCode: "",
        productType: "Raw Material",
        stockQuantity: 10,
        warehouse: "Main Yard Raw",
        location: "",
        batchNumber: "",
        unitCost: 10,
        purchaseDate: "",
        supplier: ""
      });
    } catch (err: any) {
      setFormError(err.message || "Error adding item.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 font-display">Inventory Warehouse Control</h1>
          <p className="text-slate-500 text-xs mt-0.5">Track WIP axles, finished goods, consumables, tools, and batch costs.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Stock Item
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

      {/* Grid Filter */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative col-span-2">
          <input 
            type="text"
            placeholder="Search item code, batch number, warehouse..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all font-mono"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <select 
          value={warehouseFilter}
          onChange={(e) => setWarehouseFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
        >
          <option value="All">All Warehouses</option>
          <option value="Main Yard Raw">Main Yard Raw</option>
          <option value="Secondary Yard">Secondary Yard</option>
          <option value="Finished Axle Warehouse">Finished Axle Warehouse</option>
          <option value="Consumables Store">Consumables Store</option>
        </select>
      </div>

      {/* Inventory table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-[10px] uppercase tracking-wider font-bold border-b border-slate-200">
                <th className="px-5 py-3">Item Code</th>
                <th className="px-5 py-3">Product Type</th>
                <th className="px-5 py-3">Stock Quantity</th>
                <th className="px-5 py-3">Warehouse Location</th>
                <th className="px-5 py-3">Batch Number</th>
                <th className="px-5 py-3">Unit Cost</th>
                <th className="px-5 py-3">Supplier</th>
                <th className="px-5 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-slate-400">
                    No active stock items found in warehouse inventory.
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-950">{item.itemCode}</td>
                    <td className="px-5 py-3.5 text-slate-600 font-semibold">{item.productType}</td>
                    <td className="px-5 py-3.5 font-bold font-mono text-slate-800">{item.stockQuantity}</td>
                    <td className="px-5 py-3.5">
                      <div className="text-slate-700 font-semibold">{item.warehouse}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{item.location}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 font-mono">{item.batchNumber}</td>
                    <td className="px-5 py-3.5 text-slate-600 font-mono">${item.unitCost.toFixed(2)}</td>
                    <td className="px-5 py-3.5 text-slate-500 font-medium">{item.supplier}</td>
                    <td className="px-5 py-3.5 text-right">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        item.status === "In Stock" 
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SINGLE ITEM ADD */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-xl overflow-hidden border border-slate-200 animate-fade-in">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-semibold font-display text-slate-900 flex items-center gap-1.5">
                <Package className="w-5 h-5 text-blue-600" />
                Register Stock Item
              </h2>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitSingle} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-700 rounded-lg text-xs font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Item Code *</label>
                  <input 
                    type="text" required placeholder="e.g. COMP-1092"
                    value={formData.itemCode}
                    onChange={(e) => setFormData({...formData, itemCode: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Product Class</label>
                  <select 
                    value={formData.productType}
                    onChange={(e) => setFormData({...formData, productType: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Raw Material">Raw Material</option>
                    <option value="Semi Finished">Semi Finished</option>
                    <option value="Finished Goods">Finished Goods</option>
                    <option value="Consumables">Consumables</option>
                    <option value="Tools">Tools</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Stock Qty *</label>
                  <input 
                    type="number" required min={0}
                    value={formData.stockQuantity}
                    onChange={(e) => setFormData({...formData, stockQuantity: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Unit Cost ($)</label>
                  <input 
                    type="number" step="0.01" value={formData.unitCost}
                    onChange={(e) => setFormData({...formData, unitCost: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Batch Number</label>
                  <input 
                    type="text" placeholder="e.g. B-998"
                    value={formData.batchNumber}
                    onChange={(e) => setFormData({...formData, batchNumber: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Supplier *</label>
                  <select 
                    required
                    value={formData.supplier}
                    onChange={(e) => setFormData({...formData, supplier: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="">-- Choose Supplier --</option>
                    {masterSuppliers.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Purchase Date</label>
                  <input 
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({...formData, purchaseDate: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Warehouse Site</label>
                  <select 
                    value={formData.warehouse}
                    onChange={(e) => setFormData({...formData, warehouse: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Main Yard Raw">Main Yard Raw</option>
                    <option value="Secondary Yard">Secondary Yard</option>
                    <option value="Finished Axle Warehouse">Finished Axle Warehouse</option>
                    <option value="Consumables Store">Consumables Store</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Location Tag (Row/Shelf)</label>
                  <input 
                    type="text" placeholder="Rack F-1 Shelf 2"
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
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
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
                >
                  Commit Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SPREADSHEET INVENTORY IMPORT */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-200 animate-fade-in flex flex-col max-h-[80vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-semibold font-display text-slate-900 flex items-center gap-1.5">
                <Upload className="w-5 h-5 text-blue-600" />
                Spreadsheet Import: Warehouse Inventory
              </h2>
              <button onClick={() => setIsImportOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Required Columns</h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">Item Code, Product Type, Qty, Warehouse, Location, Batch, Unit Cost.</p>
                </div>
                <button 
                  type="button" onClick={handleDownloadTemplate}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-100 rounded text-[11px] font-semibold flex items-center gap-1"
                >
                  <FileDown className="w-3.5 h-3.5" /> Template
                </button>
              </div>

              {!uploadedFileName ? (
                <div 
                  className="border-2 border-dashed border-slate-200 hover:border-slate-300 rounded-xl p-8 text-center flex flex-col items-center justify-center cursor-pointer transition-all"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-10 h-10 text-slate-400 mb-2" />
                  <span className="text-slate-700 text-sm font-semibold">Browse for Excel/CSV stock spreadsheet</span>
                  <input 
                    type="file" ref={fileInputRef} accept=".csv" className="hidden"
                    onChange={handleFileInput}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-emerald-50 text-emerald-800 border border-emerald-100 p-3 rounded-lg text-xs font-semibold flex justify-between items-center">
                    <span>Loaded: {uploadedFileName} ({importedRows.length} items parsed)</span>
                    <button onClick={() => setUploadedFileName("")} className="text-emerald-700 hover:text-emerald-900">Change</button>
                  </div>

                  <div className="border border-slate-200 rounded-lg overflow-hidden max-h-40 overflow-y-auto text-[11px] font-mono">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 sticky top-0 text-slate-500 font-bold uppercase">
                        <tr className="border-b border-slate-200">
                          <th className="p-2 pl-3">Item Code</th>
                          <th className="p-2">Type</th>
                          <th className="p-2">Qty</th>
                          <th className="p-2">Warehouse</th>
                          <th className="p-2 pr-3 text-right">Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importedRows.map((row, i) => (
                          <tr key={i} className="hover:bg-slate-50/50">
                            <td className="p-2 pl-3 font-bold text-slate-800">{row.itemCode}</td>
                            <td className="p-2">{row.productType}</td>
                            <td className="p-2 font-bold text-blue-600">{row.stockQuantity}</td>
                            <td className="p-2">{row.warehouse}</td>
                            <td className="p-2 pr-3 text-right text-slate-500">${row.unitCost.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-2">
              <button 
                type="button" onClick={() => setIsImportOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              {uploadedFileName && (
                <button 
                  type="button" onClick={handleApplyImport}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
                >
                  Verify &amp; Import Stocks
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
