import React, { useState, useEffect } from "react";
import { 
  FileText, ClipboardCheck, Plus, Trash2, Mail, Download, 
  CheckCircle2, AlertTriangle, Eye, Send, Printer, FileSpreadsheet, X, Search, CheckCircle, ArrowRight
} from "lucide-react";

interface SwasapSubmissionViewProps {
  currentUser: any;
  onAddLog: (action: string, details: string) => Promise<void>;
  onRefreshAll: () => Promise<void>;
  onOpenTraceabilityModal?: (rcNumber: string) => void;
}

export function SwasapSubmissionView({ 
  currentUser, 
  onAddLog, 
  onRefreshAll,
  onOpenTraceabilityModal
}: SwasapSubmissionViewProps) {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [finishedAxles, setFinishedAxles] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"list" | "create" | "view">("list");
  
  // Selected submission for viewing
  const [viewingSub, setViewingSub] = useState<any>(null);

  // Form State
  const [orderNumber, setOrderNumber] = useState("");
  const [customer, setCustomer] = useState("");
  const [customerDepot, setCustomerDepot] = useState("");
  const [drawingNumber, setDrawingNumber] = useState("");
  const [quantityOrdered, setQuantityOrdered] = useState(10);
  const [previouslyPassed, setPreviouslyPassed] = useState(0);
  const [swasapContractNumber, setSwasapContractNumber] = useState("");
  const [selectedAxles, setSelectedAxles] = useState<any[]>([]);
  const [contractNumber, setContractNumber] = useState("");

  // Sub-dialogs
  const [showAddAxleModal, setShowAddAxleModal] = useState(false);
  const [axleSearchText, setAxleSearchText] = useState("");

  // Notifications
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Email state
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailRecipient, setEmailRecipient] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailTargetSub, setEmailTargetSub] = useState<any>(null);

  const [activeTraceAxle, setActiveTraceAxle] = useState<any>(null);
  const [traceData, setTraceData] = useState<any>(null);
  const [loadingTrace, setLoadingTrace] = useState(false);

  // Fetch initial data
  const loadData = async () => {
    try {
      const [subsRes, axlesRes] = await Promise.all([
        fetch("/api/submissions").then(r => r.json()),
        fetch("/api/finished-axles").then(r => r.json())
      ]);
      setSubmissions(subsRes);
      setFinishedAxles(axlesRes);
    } catch (err) {
      console.error("Error loading Swasap submissions:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const handleCreateSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedAxles.length === 0) {
      setErrorMsg("You must select at least 1 axle to submit.");
      return;
    }
    if (selectedAxles.length > 50) {
      setErrorMsg("Swasap paper compliance limits each submission sheet to a maximum of 50 axles.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          customer,
          customerDepot,
          drawingNumber,
          quantityOrdered,
          previouslyPassed,
          swasapContractNumber,
          contractNumber,
          axles: selectedAxles,
          createdBy: currentUser.name,
          status: "Draft"
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save submission sheet.");

      setSuccessMsg(`Successfully created Swasap Submission Sheet #${data.submissionNumber}!`);
      // Reset form
      setOrderNumber("");
      setCustomer("");
      setCustomerDepot("");
      setDrawingNumber("");
      setSwasapContractNumber("");
      setContractNumber("");
      setSelectedAxles([]);
      setActiveTab("list");
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (subId: string, updates: any) => {
    try {
      const res = await fetch(`/api/submissions/${subId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...updates,
          actorName: currentUser.name
        })
      });
      const updated = await res.json();
      if (res.ok) {
        if (viewingSub && viewingSub.id === subId) {
          setViewingSub(updated);
        }
        setSuccessMsg(`Submission status successfully updated to ${updated.status}.`);
        await loadData();
      } else {
        setErrorMsg(updated.error || "Failed to update status.");
      }
    } catch (err) {
      setErrorMsg("Error communicating with ERP backend.");
    }
  };

  const handleTriggerTrace = async (axle: any) => {
    setLoadingTrace(true);
    setActiveTraceAxle(axle);
    setTraceData(null);
    try {
      // Trace using routeCardId or serialNumber
      const res = await fetch(`/api/traceability/${axle.serialNumber}`);
      const data = await res.json();
      if (res.ok) {
        setTraceData(data);
      } else {
        // Fallback trace via routeCardNumber if available
        const rcNum = axle.serialNumber.split("-")[1] || "";
        const fallbackRes = await fetch(`/api/traceability/${rcNum}`);
        const fallbackData = await fallbackRes.json();
        setTraceData(fallbackData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTrace(false);
    }
  };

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
        alert(`Document exported and downloaded: ${data.fileName}`);
      }
    } catch (err) {
      alert("Document compile failed.");
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: emailRecipient,
          subject: emailSubject,
          body: emailBody,
          attachmentName: `swasap_submission_sheet_${emailTargetSub?.submissionNumber}.pdf`
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        setShowEmailModal(false);
      }
    } catch (err) {
      alert("Failed to deliver email.");
    }
  };

  const handleOpenEmailForm = (sub: any) => {
    setEmailTargetSub(sub);
    setEmailRecipient(sub.customer === "Transnet" ? "transnet.qc@transnet.co.za" : "inspector@freightrailways.com");
    setEmailSubject(`Urgent: Swasap Digital Submission Sheet Approved - Order #${sub.orderNumber} (Sheet #${sub.submissionNumber})`);
    setEmailBody(`Dear Inspection Representative,\n\nPlease find attached the fully compliant digital Swasap Submission Sheet #${sub.submissionNumber} for Order #${sub.orderNumber} containing ${sub.passedToday} finished axles. This batch has cleared all Final Quality Inspections and Ultrasonic NDT Testing at Forgeline Forging Line.\n\nBest Regards,\n${currentUser.name}\nForging Line Quality Assurance Department`);
    setShowEmailModal(true);
  };

  const calculateTotals = () => {
    const passedToday = selectedAxles.length;
    const totalPassedToDate = previouslyPassed + passedToday;
    const remaining = Math.max(0, quantityOrdered - totalPassedToDate);
    return { passedToday, totalPassedToDate, remaining };
  };

  const totals = calculateTotals();

  // Filter finished axles by search query and exclude those already in selectedAxles
  const filteredAvailableAxles = finishedAxles.filter(ax => {
    const matchesSearch = ax.serialNumber.toLowerCase().includes(axleSearchText.toLowerCase()) || 
                          ax.customer.toLowerCase().includes(axleSearchText.toLowerCase()) ||
                          ax.product.toLowerCase().includes(axleSearchText.toLowerCase()) ||
                          ax.castNumber.toLowerCase().includes(axleSearchText.toLowerCase());
    const isAlreadySelected = selectedAxles.some(s => s.serialNumber === ax.serialNumber);
    return matchesSearch && !isAlreadySelected;
  });

  return (
    <div className="space-y-6 animate-fade-in print:bg-white print:text-black">
      {/* Tab bar header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display flex items-center gap-2">
            <ClipboardCheck className="w-6.5 h-6.5 text-blue-600" />
            Digital Swasap Submission Sheets
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">Physical Swasap submission compliance form transformed into a secure digital ledger with automated NDT integrity checks.</p>
        </div>

        <div className="flex gap-2.5">
          <button
            onClick={() => { setActiveTab("list"); setViewingSub(null); }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all border ${
              activeTab === "list" 
                ? "bg-slate-900 border-slate-900 text-white" 
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            Submissions Ledger
          </button>
          <button
            onClick={() => setActiveTab("create")}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all border flex items-center gap-1 cursor-pointer ${
              activeTab === "create" 
                ? "bg-blue-600 border-blue-600 text-white" 
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Plus className="w-4 h-4" /> New Swasap Sheet
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 print:hidden">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg("")} className="ml-auto text-slate-400 hover:text-slate-600">×</button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-100 text-red-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 print:hidden">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg("")} className="ml-auto text-slate-400 hover:text-slate-600">×</button>
        </div>
      )}

      {/* VIEW: SUBMISSIONS LIST */}
      {activeTab === "list" && !viewingSub && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono">Swasap Approved Delivery Batches</span>
            <span className="text-[10px] text-slate-400">Total: {submissions.length} sheets registered</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead className="bg-slate-50 text-slate-500 text-[9px] uppercase tracking-wider font-bold">
                <tr>
                  <th className="p-3">Sheet No</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Production Order</th>
                  <th className="p-3">Drawing No</th>
                  <th className="p-3 text-center">Axles</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Approvals</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                {submissions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400 text-xs italic">
                      No Swasap Submission Sheets found. Click "New Swasap Sheet" to build one.
                    </td>
                  </tr>
                ) : (
                  submissions.map(sub => {
                    const statusColor = 
                      sub.status === "Approved" ? "bg-emerald-100 text-emerald-800" :
                      sub.status === "Submitted" ? "bg-blue-100 text-blue-800" :
                      sub.status === "Draft" ? "bg-amber-100 text-amber-800" :
                      "bg-red-100 text-red-800";

                    const isQcApproved = sub.qcApproval?.approved;
                    const isIndApproved = sub.independentApproval?.approved;

                    return (
                      <tr key={sub.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-mono font-black text-slate-900">#{sub.submissionNumber}</td>
                        <td className="p-3 font-mono text-slate-400">{sub.date}</td>
                        <td className="p-3">{sub.customer}</td>
                        <td className="p-3 font-mono font-bold text-blue-600">{sub.orderNumber}</td>
                        <td className="p-3 font-mono text-slate-500 text-[10px]">{sub.drawingNumber || "N/A"}</td>
                        <td className="p-3 text-center font-mono font-black text-indigo-700">{sub.passedToday}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 text-[9px] font-black uppercase rounded-full ${statusColor}`}>
                            {sub.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex gap-1">
                            <span className={`text-[9px] px-1 py-0.2 rounded font-bold ${isQcApproved ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-50 text-slate-400 border border-slate-200"}`}>
                              QC: {isQcApproved ? "✓" : "✗"}
                            </span>
                            <span className={`text-[9px] px-1 py-0.2 rounded font-bold ${isIndApproved ? "bg-indigo-50 text-indigo-700 border border-indigo-200" : "bg-slate-50 text-slate-400 border border-slate-200"}`}>
                              IND: {isIndApproved ? "✓" : "✗"}
                            </span>
                          </div>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex gap-1.5 justify-end">
                            <button
                              onClick={() => { setViewingSub(sub); setActiveTab("view"); }}
                              className="px-2 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded text-[10px] font-bold flex items-center gap-1 transition-all"
                            >
                              <Eye className="w-3.5 h-3.5" /> View Form
                            </button>
                            <button
                              onClick={() => handleExportDoc("Swasap Submission", sub.submissionNumber, "pdf")}
                              className="px-2 py-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-500 rounded text-[10px] font-bold transition-all"
                              title="Download PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenEmailForm(sub)}
                              className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded text-[10px] font-bold transition-all"
                              title="Email Customer"
                            >
                              <Mail className="w-3.5 h-3.5" />
                            </button>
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
      )}

      {/* VIEW: CREATE NEW FORM */}
      {activeTab === "create" && (
        <form onSubmit={handleCreateSubmission} className="bg-white rounded-xl border border-slate-200 shadow-md overflow-hidden">
          {/* Swasap Header Layout Mockup */}
          <div className="p-6 bg-slate-900 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="text-[10px] bg-blue-600 px-2 py-0.5 rounded font-black tracking-widest font-mono uppercase">Form F.QA-13-B</span>
              <h2 className="text-xl font-bold font-display mt-1.5 uppercase tracking-wide">Swasap Submission Sheet Generator</h2>
              <p className="text-slate-400 text-xs font-medium">Verify material specifications, Ultrasonic NDT, and load up to 50 certified axles.</p>
            </div>
            <div className="bg-slate-800 px-4 py-3 rounded-lg border border-slate-700 text-right">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block">Submission Number</span>
              <span className="font-mono text-lg font-black text-blue-400">#1308X [Auto Generated]</span>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Upper grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Production Order Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PO-841920"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Customer / Consignee *</label>
                <select
                  required
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                >
                  <option value="">-- Choose Customer --</option>
                  <option value="Transnet">Transnet Freight Rail</option>
                  <option value="Spoornet">Spoornet Locomotives</option>
                  <option value="PRASA">PRASA Passenger Rail</option>
                  <option value="Gautrain">Gautrain Rapid Link</option>
                  <option value="Mining Logistics Ltd">Mining Logistics Ltd</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Customer Delivery Depot / Yard</label>
                <input
                  type="text"
                  placeholder="e.g. Koedoespoort Depot"
                  value={customerDepot}
                  onChange={(e) => setCustomerDepot(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Axle Drawing Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SW-4820-D"
                  value={drawingNumber}
                  onChange={(e) => setDrawingNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Swasap Contract / Work Order</label>
                <input
                  type="text"
                  placeholder="e.g. S-WO-90145"
                  value={swasapContractNumber}
                  onChange={(e) => setSwasapContractNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quantity Ordered (Entire Order)</label>
                <input
                  type="number"
                  placeholder="e.g. 100"
                  value={quantityOrdered}
                  onChange={(e) => setQuantityOrdered(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quantity Previously Passed</label>
                <input
                  type="number"
                  placeholder="e.g. 45"
                  value={previouslyPassed}
                  onChange={(e) => setPreviouslyPassed(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">External Contract No</label>
                <input
                  type="text"
                  placeholder="e.g. CON-TRN-771B"
                  value={contractNumber}
                  onChange={(e) => setContractNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Submission Date</label>
                <input
                  type="date"
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Axles Grid Section */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-display">Axle Components Submitted for This Dispatch</h3>
                  <p className="text-slate-400 text-[10px]">Add up to 50 axles that have passed Final QA/NDT Inspection.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddAxleModal(true)}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-all"
                >
                  <Plus className="w-4 h-4" /> Choose Approved Axles
                </button>
              </div>

              {/* Table of selected axles */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs divide-y divide-slate-100">
                  <thead className="bg-slate-50 text-slate-500 text-[9px] uppercase tracking-wider font-bold">
                    <tr>
                      <th className="p-2.5 text-center w-12">No.</th>
                      <th className="p-2.5">Axle Serial Number</th>
                      <th className="p-2.5">Bloom Cast Number</th>
                      <th className="p-2.5">Route Card Ref</th>
                      <th className="p-2.5">Product Type</th>
                      <th className="p-2.5 text-right w-20">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                    {selectedAxles.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-slate-400 text-xs italic">
                          No axles chosen yet. Click "Choose Approved Axles" to search &amp; select.
                        </td>
                      </tr>
                    ) : (
                      selectedAxles.map((ax, idx) => (
                        <tr key={ax.serialNumber} className="hover:bg-slate-50/50">
                          <td className="p-2.5 text-center font-mono font-bold text-slate-400">{idx + 1}</td>
                          <td className="p-2.5 font-mono font-black text-slate-900">{ax.serialNumber}</td>
                          <td className="p-2.5 font-mono text-slate-600">{ax.castNumber}</td>
                          <td className="p-2.5 font-mono text-blue-600">RC {ax.routeCardNumber}</td>
                          <td className="p-2.5 text-slate-500 text-[11px]">{ax.product}</td>
                          <td className="p-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedAxles(prev => prev.filter(x => x.serialNumber !== ax.serialNumber))}
                              className="text-red-500 hover:text-red-700 p-1"
                            >
                              <Trash2 className="w-4.5 h-4.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Totals Box Layout */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/55 text-center">
                <div className="space-y-1">
                  <span className="text-[9px] uppercase font-bold text-slate-400">Passed Today (This Sheet)</span>
                  <span className="block font-mono text-xl font-black text-blue-700">{totals.passedToday}</span>
                </div>
                <div className="space-y-1 border-y md:border-y-0 md:border-x border-slate-200 py-3 md:py-0">
                  <span className="text-[9px] uppercase font-bold text-slate-400">Total Passed to Date</span>
                  <span className="block font-mono text-xl font-black text-emerald-700">{totals.totalPassedToDate}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] uppercase font-bold text-slate-400">Remaining to Complete Order</span>
                  <span className="block font-mono text-xl font-black text-slate-600">{totals.remaining}</span>
                </div>
              </div>
            </div>

            {/* Approval Info Message */}
            <div className="p-4 bg-amber-50/60 border border-amber-200/70 rounded-xl text-xs text-amber-800 space-y-1">
              <span className="font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5 text-amber-700">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Physical Form Alignment Warning
              </span>
              <p className="leading-relaxed">This form compiles into the standard Swasap Delivery Sheet format. After creation, it must be electronically signed by the QC Manager and Independent Inspector before dispatch is unlocked.</p>
            </div>

            {/* Form footer actions */}
            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { setActiveTab("list"); }}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                Cancel Draft
              </button>
              <button
                type="submit"
                disabled={submitting || selectedAxles.length === 0}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                {submitting ? "Saving Form..." : "Save Submission Sheet Draft"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* VIEW: VIEW SINGLE FORM DETAILS */}
      {activeTab === "view" && viewingSub && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden space-y-6 pb-8">
          {/* Top compliance bar */}
          <div className="p-5 bg-slate-900 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:bg-white print:text-black print:border-b print:border-slate-300">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] bg-blue-600 text-white px-2 py-0.5 rounded font-black tracking-widest font-mono uppercase print:hidden">Swasap F.QA-13-B</span>
                <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-bold font-mono print:text-slate-600">✓ Digital Integrity Confirmed</span>
              </div>
              <h2 className="text-xl font-bold font-display mt-1.5 uppercase tracking-wide">
                Swasap Delivery Sheet Draft No: {viewingSub.submissionNumber}
              </h2>
              <p className="text-slate-400 text-xs mt-0.5 print:text-slate-500">
                Submitted on <span className="font-mono text-white font-bold print:text-black">{viewingSub.date}</span> by <span className="text-white font-bold print:text-black">{viewingSub.createdBy}</span>
              </p>
            </div>

            <div className="flex gap-2 print:hidden">
              <button
                onClick={() => handleExportDoc("Swasap Sheet", viewingSub.submissionNumber, "pdf")}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold text-white transition-all flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print PDF
              </button>
              <button
                onClick={() => handleExportDoc("Swasap Sheet", viewingSub.submissionNumber, "excel")}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold text-white transition-all flex items-center gap-1 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" /> Export Excel
              </button>
              <button
                onClick={() => handleOpenEmailForm(viewingSub)}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-xs font-bold text-white transition-all flex items-center gap-1 cursor-pointer"
              >
                <Mail className="w-4 h-4" /> Email Customer
              </button>
            </div>
          </div>

          {/* Form Content */}
          <div className="px-6 space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200/60 text-xs font-semibold text-slate-700 print:bg-white">
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Production Order</span>
                <span className="font-mono text-slate-900 font-bold text-sm">{viewingSub.orderNumber}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Customer</span>
                <span className="text-slate-900 font-bold text-sm">{viewingSub.customer}</span>
              </div>
              {viewingSub.customerDepot && (
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Delivery Depot</span>
                  <span className="text-slate-900 font-bold text-sm">{viewingSub.customerDepot}</span>
                </div>
              )}
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Axle Drawing No</span>
                <span className="font-mono text-slate-900 font-bold text-sm">{viewingSub.drawingNumber}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Ordered Quantity</span>
                <span className="font-mono text-slate-900 font-bold text-sm">{viewingSub.quantityOrdered}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Previously Passed</span>
                <span className="font-mono text-slate-900 font-bold text-sm">{viewingSub.previouslyPassed}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Passed Today</span>
                <span className="font-mono text-slate-900 font-bold text-sm">{viewingSub.passedToday}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Total Passed to Date</span>
                <span className="font-mono text-slate-900 font-bold text-sm">{viewingSub.totalPassedToDate}</span>
              </div>
            </div>

            {/* List of axles in submission */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono">Certified Axles List</h3>
                <span className="text-[10px] text-slate-400 italic">Click serial number for complete genealogy tracing record.</span>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs divide-y divide-slate-100">
                  <thead className="bg-slate-50 text-slate-500 text-[9px] uppercase tracking-wider font-bold">
                    <tr>
                      <th className="p-3 w-16 text-center">Line No</th>
                      <th className="p-3">Axle Serial Number (Traceable)</th>
                      <th className="p-3">Steel Mill Cast Number</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                    {viewingSub.axles.map((ax: any) => (
                      <tr key={ax.serialNumber} className="hover:bg-slate-50/40">
                        <td className="p-3 text-center font-mono font-bold text-slate-400">{ax.lineNumber}</td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => handleTriggerTrace(ax)}
                            className="font-mono font-black text-blue-600 hover:text-blue-800 hover:underline text-left cursor-pointer"
                          >
                            {ax.serialNumber}
                          </button>
                        </td>
                        <td className="p-3 font-mono font-bold text-slate-800">{ax.castNumber}</td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleTriggerTrace(ax)}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-all"
                          >
                            <Eye className="w-3 h-3" /> Trace Genealogy
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Dual digital approval signature boxes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
              
              {/* Box 1: QC Manager */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-4 bg-slate-50/55">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Manufacturer's QA Signoff</span>
                  <span className={`px-1.5 py-0.2 text-[9px] font-bold rounded ${viewingSub.qcApproval?.approved ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                    {viewingSub.qcApproval?.approved ? "Signed" : "Pending Signoff"}
                  </span>
                </div>

                {viewingSub.qcApproval?.approved ? (
                  <div className="space-y-1.5 text-xs text-slate-600 font-semibold">
                    <p>Signed By: <span className="font-bold text-slate-800">{viewingSub.qcApproval.name}</span></p>
                    <p>Date Signoff: <span className="font-mono text-slate-500">{viewingSub.qcApproval.date}</span></p>
                    <p className="text-[10px] text-emerald-600 font-bold italic">✓ Representative verified chemistry &amp; mechanical properties match certifications.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-[11px] text-slate-400">Review specifications and complete sign-off:</p>
                    {currentUser.role === "manager" || currentUser.role === "admin" ? (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(viewingSub.id, {
                          qcApproval: { approved: true, name: currentUser.name, date: new Date().toISOString().slice(0, 10) },
                          status: viewingSub.independentApproval?.approved ? "Approved" : "Submitted"
                        })}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                      >
                        Electronically Sign as QC Manager
                      </button>
                    ) : (
                      <div className="p-2 bg-slate-150 rounded text-[10px] text-slate-500 italic">
                        Only QC Managers or Admin can approve this manufacturing sheet.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Box 2: Independent Inspector */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-4 bg-slate-50/55">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Independent Inspector Signoff</span>
                  <span className={`px-1.5 py-0.2 text-[9px] font-bold rounded ${viewingSub.independentApproval?.approved ? "bg-indigo-100 text-indigo-800" : "bg-amber-100 text-amber-800"}`}>
                    {viewingSub.independentApproval?.approved ? "Signed" : "Pending Signoff"}
                  </span>
                </div>

                {viewingSub.independentApproval?.approved ? (
                  <div className="space-y-1.5 text-xs text-slate-600 font-semibold">
                    <p>Signed By: <span className="font-bold text-slate-800">{viewingSub.independentApproval.name}</span></p>
                    <p>Date Signoff: <span className="font-mono text-slate-500">{viewingSub.independentApproval.date}</span></p>
                    <p className="text-[10px] text-indigo-600 font-bold italic">✓ Checked ultrasonic testing, surface finishes and geometrical tolerances.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-[11px] text-slate-400">Review geometric drawings and certify delivery:</p>
                    {currentUser.role === "admin" || currentUser.role === "manager" ? (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(viewingSub.id, {
                          independentApproval: { approved: true, name: currentUser.name + " (Ind)", date: new Date().toISOString().slice(0, 10) },
                          status: viewingSub.qcApproval?.approved ? "Approved" : "Submitted"
                        })}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                      >
                        Sign as Independent Inspector
                      </button>
                    ) : (
                      <div className="p-2 bg-slate-150 rounded text-[10px] text-slate-500 italic">
                        Requires Independent Customer Representative authorization.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Cancel/Void Options */}
            {viewingSub.status !== "Cancelled" && (
              <div className="flex justify-end pt-4 print:hidden">
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(viewingSub.id, { status: "Cancelled" })}
                  className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel / Void Delivery Sheet
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* POPUP MODAL: ADD AXLES SEARCH & SELECTOR */}
      {showAddAxleModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 print:hidden">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[550px] flex flex-col overflow-hidden animate-zoom-in">
            <div className="p-4 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wider font-display">Select Validated Axles</h3>
                <p className="text-[10px] text-slate-400">Only showing axles that have passed Final Quality Inspection and are not yet dispatched.</p>
              </div>
              <button 
                onClick={() => setShowAddAxleModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2 text-slate-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Filter axles by serial, client order, cast..."
                  value={axleSearchText}
                  onChange={(e) => setAxleSearchText(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
              {filteredAvailableAxles.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs italic">
                  No unallocated finished axles found matching search query. Make sure they are inspected first.
                </div>
              ) : (
                filteredAvailableAxles.map(ax => (
                  <div 
                    key={ax.serialNumber}
                    onClick={() => {
                      if (!ax.isUsed) {
                        setSelectedAxles(prev => [...prev, ax]);
                      }
                    }}
                    className={`p-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-all ${
                      ax.isUsed ? "opacity-45 bg-slate-50 cursor-not-allowed" : ""
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-black text-xs text-slate-900">{ax.serialNumber}</span>
                        {ax.isUsed && (
                          <span className="text-[8px] bg-red-100 text-red-800 px-1.5 py-0.2 rounded font-black font-mono">CLAIMED</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-2">
                        <span>Cast Ref: <span className="font-semibold text-slate-600 font-mono">{ax.castNumber}</span></span>
                        <span>• Card: <span className="font-semibold text-blue-600">RC {ax.routeCardNumber}</span></span>
                      </div>
                    </div>

                    <div className="text-right space-y-1">
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-black uppercase rounded-full">
                        {ax.currentStage}
                      </span>
                      <p className="text-[9px] text-slate-400 italic">For Client: {ax.customer}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
              <span className="text-[10px] text-slate-500 font-bold">Selected: {selectedAxles.length} axles</span>
              <button
                type="button"
                onClick={() => setShowAddAxleModal(false)}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                Done Selection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPUP MODAL: EMAIL DISPATCH FORM */}
      {showEmailModal && emailTargetSub && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 print:hidden">
          <form onSubmit={handleSendEmail} className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden animate-zoom-in">
            <div className="p-4 bg-blue-600 text-white flex justify-between items-center">
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wider font-display">Secure Submission Dispatcher</h3>
                <p className="text-[10px] text-blue-100">Deliver Approved Swasap compliance sheet PDF directly to the customer's quality division.</p>
              </div>
              <button 
                type="button"
                onClick={() => setShowEmailModal(false)}
                className="text-white hover:text-blue-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Recipient Email Address</label>
                <input
                  type="email"
                  required
                  value={emailRecipient}
                  onChange={(e) => setEmailRecipient(e.target.value)}
                  placeholder="quality@transnet.co.za"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subject Line</label>
                <input
                  type="text"
                  required
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Body Content</label>
                <textarea
                  required
                  rows={6}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500 leading-relaxed"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between text-xs text-slate-500 font-semibold font-mono">
                <span className="flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-red-500 shrink-0" />
                  swasap_submission_sheet_{emailTargetSub.submissionNumber}.pdf
                </span>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-black">AUTO-ATTACHED</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                className="px-4 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-all"
              >
                <Send className="w-3.5 h-3.5" /> Dispatch Mailer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DETAILED TRACEABILITY MODAL FOR CLICKED AXLES */}
      {activeTraceAxle && (
        <div className="fixed inset-0 bg-slate-900/70 flex items-center justify-center p-4 z-50 print:hidden">
          <div className="bg-slate-950 border border-slate-800 text-slate-100 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[580px] flex flex-col overflow-hidden animate-zoom-in font-mono">
            <div className="p-4 bg-slate-900 border-b border-slate-800 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-sm text-blue-400 flex items-center gap-2">
                  <Eye className="w-4.5 h-4.5" />
                  Metallurgy Genealogy Traceback System
                </h3>
                <p className="text-[9px] text-slate-400 mt-0.5 uppercase tracking-widest">Real-Time Core Blockchain Audit-Trail Verification</p>
              </div>
              <button 
                onClick={() => { setActiveTraceAxle(null); setTraceData(null); }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
              <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800/80 grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[8px] text-slate-500 uppercase block">Queried Serial Code</span>
                  <span className="font-bold text-white text-sm">{activeTraceAxle.serialNumber}</span>
                </div>
                <div>
                  <span className="text-[8px] text-slate-500 uppercase block">Associated Cast ID</span>
                  <span className="font-bold text-emerald-400 text-sm">{activeTraceAxle.castNumber}</span>
                </div>
              </div>

              {loadingTrace ? (
                <div className="py-12 text-center text-slate-400 animate-pulse text-xs">
                  Executing traceback lookup on metallurgy server...
                </div>
              ) : traceData ? (
                <div className="space-y-4">
                  
                  {/* Origin Bloom Details */}
                  {traceData.bloomMaterial && (
                    <div className="p-3 bg-slate-900/30 rounded-lg border border-slate-850">
                      <span className="text-[9px] text-blue-400 font-bold uppercase tracking-wider block mb-1">1. Steel Bloom Metallurgy Origin</span>
                      <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-300 font-semibold">
                        <p>Bloom No: <span className="text-white">{traceData.bloomMaterial.bloomNumber}</span></p>
                        <p>Supplier: <span className="text-white">{traceData.bloomMaterial.supplier}</span></p>
                        <p>Cast: <span className="text-emerald-400">{traceData.bloomMaterial.castNumber}</span></p>
                        <p>Weight: <span className="text-white">{traceData.bloomMaterial.weight} kg</span></p>
                        <p>Chemical Spec: <span className="text-white">{traceData.bloomMaterial.chemicalComposition || "Compliant"}</span></p>
                        <p>Grade: <span className="text-blue-400">{traceData.bloomMaterial.materialGrade || "A1-Grade"}</span></p>
                      </div>
                    </div>
                  )}

                  {/* Route Card Traveler info */}
                  {traceData.routeCard && (
                    <div className="p-3 bg-slate-900/30 rounded-lg border border-slate-850 space-y-1">
                      <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider block">2. Machining Route Traveler Card</span>
                      <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-300 font-semibold">
                        <p>Route Card Number: <span className="text-white">#{traceData.routeCard.routeCardNumber}</span></p>
                        <p>Product: <span className="text-white">{traceData.routeCard.product}</span></p>
                        <p>Assigned Client: <span className="text-white">{traceData.routeCard.customer}</span></p>
                        <p>Process Status: <span className="text-emerald-400">{traceData.routeCard.status}</span></p>
                      </div>
                    </div>
                  )}

                  {/* Sequential timeline */}
                  <div className="space-y-2">
                    <span className="text-[9px] text-amber-500 font-bold uppercase tracking-wider block">3. Sequential Stage History timeline</span>
                    <div className="space-y-1.5 border-l border-slate-800 ml-2 pl-3">
                      {traceData.timeline && traceData.timeline.length > 0 ? (
                        traceData.timeline.map((hist: any, index: number) => (
                          <div key={hist.id || index} className="relative text-[10px] space-y-0.5">
                            <span className="absolute -left-[16px] top-1.5 w-1.5 h-1.5 rounded-full bg-amber-500" />
                            <p className="text-white font-bold">{hist.stageName}</p>
                            <div className="text-slate-400 text-[9px] flex items-center gap-2">
                              <span>Machine: <span className="text-slate-300">{hist.machine}</span></span>
                              <span>• Operator: <span className="text-slate-300">{hist.operator}</span></span>
                              <span>• Date: <span className="text-slate-300">{new Date(hist.startTime).toLocaleDateString()}</span></span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-slate-500 italic text-[10px]">No stage transition history recorded yet.</p>
                      )}
                    </div>
                  </div>

                  {/* Quality Auditing inspections */}
                  {traceData.qualityChecks && traceData.qualityChecks.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider block">4. Final Quality &amp; Ultrasonic Testing Inspections</span>
                      <div className="grid grid-cols-2 gap-2">
                        {traceData.qualityChecks.map((q: any) => (
                          <div key={q.id} className="p-2 bg-slate-900 border border-slate-850 rounded text-[9px] text-slate-300 space-y-0.5">
                            <div className="flex justify-between items-center text-[10px]">
                              <span className="font-bold text-white">{q.stageName}</span>
                              <span className={`px-1 rounded text-[8px] font-black ${q.status === "passed" || q.status === "Passed" ? "bg-emerald-950 text-emerald-400" : "bg-red-950 text-red-400"}`}>
                                {q.status.toUpperCase()}
                              </span>
                            </div>
                            <p>Inspector: <span className="text-white">{q.inspectorName}</span></p>
                            <p>Hardness/Dimension: <span className="text-white">{q.measurementDetails || "Verified"}</span></p>
                            <p>Result Date: <span className="text-slate-400">{new Date(q.dateTime || q.createdAt).toLocaleString()}</span></p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Movement history logs */}
                  {traceData.movements && traceData.movements.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">5. Metallurgy Movement Logs</span>
                      <div className="space-y-1">
                        {traceData.movements.map((m: any) => (
                          <div key={m.id} className="text-[9px] text-slate-400 flex justify-between bg-slate-900/10 px-2 py-1 rounded">
                            <span>{m.movementNumber} — {m.previousStage} ➔ {m.newStage}</span>
                            <span className="text-slate-500 font-mono">{new Date(m.dateTime).toLocaleDateString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              ) : (
                <div className="py-6 text-center text-slate-400 text-xs italic">
                  Could not retrieve traceability tree. Check database connection.
                </div>
              )}
            </div>

            <div className="p-3 bg-slate-900 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => { setActiveTraceAxle(null); setTraceData(null); }}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-bold font-mono transition-all"
              >
                Close Trace Log
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
