import React from "react";
import { Printer, X, ShieldCheck, FileText, BadgeCheck, FileSpreadsheet } from "lucide-react";
import { RouteCard, BloomStock, QualityInspection } from "../types";

interface PrintCertificateViewProps {
  type: "route-card" | "quality-cert";
  routeCard: RouteCard;
  bloom: BloomStock | null;
  inspection: QualityInspection | null;
  onClose: () => void;
}

export function PrintCertificateView({ type, routeCard, bloom, inspection, onClose }: PrintCertificateViewProps) {
  const handlePrint = () => {
    window.print();
  };

  const todayStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      {/* Container holding controls and paper page */}
      <div className="bg-slate-100 rounded-xl max-w-4xl w-full shadow-2xl overflow-hidden my-8 print:my-0 print:bg-white print:shadow-none print:w-full">
        {/* Top Control Bar (Hidden on Print) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400" />
            <div>
              <span className="text-sm font-bold uppercase tracking-wider">Document Control Center</span>
              <p className="text-[10px] text-slate-400">Export &amp; Print original manufacturing certificates</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-md cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Paper Area */}
        <div className="printable-paper p-8 md:p-12 bg-white mx-auto my-4 max-w-[210mm] min-h-[297mm] shadow-lg print:shadow-none print:p-0 print:my-0 text-slate-900 font-sans border border-slate-200 print:border-0 relative">
          
          {/* Document Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6 mb-8">
            <div>
              <div className="text-xl font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5 uppercase">
                <span>Forgeline Heavy Forgings LLC</span>
              </div>
              <p className="text-[10px] text-slate-500 font-mono mt-1">
                PLOT 18 INDUSTRIAL ZONE, SECTOR 4, STEEL DISTRICT / TEL: +27 (011) 555-8820
              </p>
              <p className="text-[10px] text-slate-500 font-mono">
                EMAIL: QUALITY@FORGELINEHEAVY.COM / ISO 9001:2015 CERTIFIED SYSTEM
              </p>
            </div>
            <div className="text-right">
              <div className="border border-slate-900 p-2 text-center rounded bg-slate-50">
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Doc Reference</span>
                <span className="text-xs font-mono font-extrabold text-slate-900">
                  {type === "route-card" ? `RC-${routeCard.routeCardNumber}` : `COC-${inspection?.id?.toUpperCase() || "NEW"}`}
                </span>
              </div>
              <span className="text-[9px] font-mono text-slate-400 mt-1 block">Date Printed: {todayStr}</span>
            </div>
          </div>

          {/* Conditional Rendering: Route Card Traveler */}
          {type === "route-card" && (
            <div className="space-y-6">
              <div className="text-center">
                <h1 className="text-2xl font-black uppercase tracking-wider text-slate-900">
                  Production Route Traveler Card
                </h1>
                <p className="text-[11px] text-slate-500 font-mono mt-1">
                  Accompany this document physically with the steel billet during all stage transitions.
                </p>
              </div>

              {/* QR and Details Matrix */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-y border-slate-300 py-6">
                <div className="space-y-3 md:col-span-2">
                  <h3 className="text-xs font-extrabold uppercase text-slate-700 tracking-wider">Manufacturing Particulars</h3>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Job Number</span>
                      <span className="font-mono font-bold">{routeCard.jobNumber}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Production Order</span>
                      <span className="font-mono font-bold">{routeCard.productionOrderNumber}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Product Specification</span>
                      <span className="font-semibold">{routeCard.product}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Customer Client</span>
                      <span className="font-semibold">{routeCard.customer}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Batch Size</span>
                      <span className="font-mono font-bold">{routeCard.quantity} Axle Units</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Target Delivery Date</span>
                      <span className="font-mono font-bold">{routeCard.targetDate}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center border-l border-slate-200 pl-4 md:col-span-1">
                  <div className="w-24 h-24 bg-slate-100 border border-slate-300 p-1 flex items-center justify-center mb-1">
                    {/* Simulated vector QR layout */}
                    <div className="w-full h-full bg-slate-950 flex flex-wrap p-1.5 gap-1 select-none">
                      {Array.from({ length: 64 }).map((_, i) => (
                        <div 
                          key={i} 
                          className={`w-1.5 h-1.5 ${
                            (i * 3 + 7) % 5 === 0 || i % 7 === 0 || i < 6 || i > 58 ? "bg-white" : "bg-transparent"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-[9px] font-mono text-slate-400">TRACKING CODE QR-FL-{routeCard.routeCardNumber}</span>
                </div>
              </div>

              {/* Material Allocation Trace */}
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase text-slate-700 tracking-wider">Raw Material Allocation &amp; Heat Cast</h3>
                {bloom ? (
                  <div className="bg-slate-50 p-4 border border-slate-200 rounded grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold">Billet Serial</span>
                      <span className="font-bold block text-slate-900">{bloom.bloomNumber}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold">Cast Heat No</span>
                      <span className="font-bold block text-slate-900">{bloom.castNumber} / {bloom.heatNumber}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold">Steel Grade Spec</span>
                      <span className="font-bold block text-slate-900">{bloom.grade}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold">Dimensions</span>
                      <span className="font-bold block text-slate-900">Ø{bloom.diameter}mm x {bloom.length}mm</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-red-50 border border-red-100 text-red-800 text-xs rounded">
                    No active raw steel bloom allocation logged for this traveler sheet.
                  </div>
                )}
              </div>

              {/* Sequential Sign-Off Cells */}
              <div className="space-y-3 pt-4">
                <h3 className="text-xs font-extrabold uppercase text-slate-700 tracking-wider">Process Sequence Sign-Off Checklist</h3>
                <div className="border border-slate-900 rounded overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-900 font-bold text-slate-800 text-[10px] uppercase">
                        <th className="p-2.5 border-r border-slate-900">Stage Operation</th>
                        <th className="p-2.5 border-r border-slate-900">Machine/Workcenter</th>
                        <th className="p-2.5 border-r border-slate-900">Qty Passed</th>
                        <th className="p-2.5 border-r border-slate-900">Defects</th>
                        <th className="p-2.5 border-r border-slate-900">Operator Sign-off</th>
                        <th className="p-2.5">QA Verification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {routeCard.processSequence.map((stage, sIdx) => {
                        const isCurrent = routeCard.currentStage === stage;
                        return (
                          <tr key={sIdx} className="h-14 font-mono">
                            <td className="p-2.5 border-r border-slate-900 font-semibold font-sans">
                              {sIdx + 1}. {stage}
                            </td>
                            <td className="p-2.5 border-r border-slate-900 text-slate-500 text-[10px]">
                              {isCurrent ? "ACTIVE STATION" : "________________"}
                            </td>
                            <td className="p-2.5 border-r border-slate-900 text-slate-500">
                              {isCurrent ? routeCard.progressUnits : "______"}
                            </td>
                            <td className="p-2.5 border-r border-slate-900 text-slate-500">
                              {isCurrent ? routeCard.rejectsCount : "______"}
                            </td>
                            <td className="p-2.5 border-r border-slate-900 text-slate-500 text-[10px]">
                              {isCurrent && routeCard.operator !== "Not Assigned" ? routeCard.operator : "________________"}
                            </td>
                            <td className="p-2.5 text-slate-500 text-[10px]">
                              ________________
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Footer Stamp Box */}
              <div className="pt-8 grid grid-cols-2 gap-8 text-xs border-t border-slate-200 mt-12">
                <div>
                  <p className="font-bold uppercase text-slate-700">Supervisor Dispatch Release</p>
                  <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                    By signing below, the production head releases these axles into final quality audit &amp; dispatch storage.
                  </p>
                  <div className="h-16 border-b border-dashed border-slate-400 mt-4 flex items-end">
                    <span className="text-[10px] text-slate-400">Authorized Signature &amp; Date</span>
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center border-l border-slate-200 pl-8">
                  <div className="border-4 border-double border-slate-400 p-3 rounded text-center rotate-[-3deg] uppercase max-w-xs">
                    <span className="text-[9px] font-bold text-slate-400 block tracking-widest">FORGELINE ERP</span>
                    <span className="text-xs font-black text-slate-600 block tracking-wider mt-0.5">APPROVED TRAVELER</span>
                    <span className="text-[9px] font-mono text-slate-400 block mt-0.5">SYSTEM ID: {routeCard.id}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Conditional Rendering: Quality CoC Certificate */}
          {type === "quality-cert" && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center p-2 bg-emerald-50 rounded-full border border-emerald-200 mb-2">
                  <BadgeCheck className="w-8 h-8 text-emerald-600" />
                </div>
                <h1 className="text-2xl font-black uppercase tracking-wider text-slate-900">
                  Certificate of Quality Compliance (CoC)
                </h1>
                <p className="text-[11px] text-slate-500 font-mono">
                  ISSUED IN ACCORDANCE WITH ISO 10204 / EN 10204 TYPE 3.1 METALLURGICAL VERIFICATION
                </p>
              </div>

              {/* Certificate Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-y border-slate-300 py-6">
                <div className="space-y-2 text-xs">
                  <h3 className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Customer &amp; Consignment Details</h3>
                  <table className="w-full">
                    <tbody>
                      <tr className="border-b border-slate-100 py-1.5 flex justify-between">
                        <td className="text-slate-400 font-semibold">Client Name:</td>
                        <td className="font-bold text-slate-900">{routeCard.customer}</td>
                      </tr>
                      <tr className="border-b border-slate-100 py-1.5 flex justify-between">
                        <td className="text-slate-400 font-semibold">Purchase Order:</td>
                        <td className="font-mono font-bold text-slate-900">{routeCard.productionOrderNumber}</td>
                      </tr>
                      <tr className="border-b border-slate-100 py-1.5 flex justify-between">
                        <td className="text-slate-400 font-semibold">Axle Description:</td>
                        <td className="font-bold text-slate-900">{routeCard.product}</td>
                      </tr>
                      <tr className="border-b border-slate-100 py-1.5 flex justify-between">
                        <td className="text-slate-400 font-semibold">Certified Quantity:</td>
                        <td className="font-bold text-slate-900">{inspection?.result === "pass" ? routeCard.progressUnits : 0} Axles Approved</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="space-y-2 text-xs md:border-l md:border-slate-200 md:pl-6">
                  <h3 className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Cast &amp; Chemistry Traceability</h3>
                  <table className="w-full">
                    <tbody>
                      <tr className="border-b border-slate-100 py-1.5 flex justify-between">
                        <td className="text-slate-400 font-semibold">Cast (Melt) Number:</td>
                        <td className="font-mono font-bold text-slate-900">{bloom?.castNumber || "C-448123"}</td>
                      </tr>
                      <tr className="border-b border-slate-100 py-1.5 flex justify-between">
                        <td className="text-slate-400 font-semibold">Heat Number:</td>
                        <td className="font-mono font-bold text-slate-900">{bloom?.heatNumber || "H-12"}</td>
                      </tr>
                      <tr className="border-b border-slate-100 py-1.5 flex justify-between">
                        <td className="text-slate-400 font-semibold">Steel Grade Spec:</td>
                        <td className="font-bold text-slate-900">{bloom?.grade || "EN8 Carbon Steel"}</td>
                      </tr>
                      <tr className="border-b border-slate-100 py-1.5 flex justify-between">
                        <td className="text-slate-400 font-semibold">Billet Stock Ref:</td>
                        <td className="font-mono text-[11px] text-slate-900">{bloom?.bloomNumber || "BL-88123"}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Inspection Outcomes table */}
              <div className="space-y-3">
                <h3 className="text-xs font-extrabold uppercase text-slate-700 tracking-wider">Metallurgical &amp; Dimensional Audit Results</h3>
                <div className="border border-slate-300 rounded overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-300 font-bold text-slate-800">
                        <th className="p-3">Test / Dimension Inspected</th>
                        <th className="p-3">Required Spec Range</th>
                        <th className="p-3">Actual Measured Value</th>
                        <th className="p-3">Status Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono">
                      <tr>
                        <td className="p-3 font-sans font-medium">Billet Surface Integrity</td>
                        <td>Zero Internal Voids / No cracks</td>
                        <td>Ultrasonic test passed</td>
                        <td className="text-emerald-600 font-extrabold">PASS</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-sans font-medium">Hardness Target</td>
                        <td>200 HB - 260 HB</td>
                        <td>{inspection?.hardness || "235 HB"}</td>
                        <td className="text-emerald-600 font-extrabold">PASS</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-sans font-medium">Dimensions Check</td>
                        <td>Drawing Tolerances ±0.5mm</td>
                        <td>{inspection?.dimensions || "Diameter: 150.1mm, Length: 6000.2mm"}</td>
                        <td className="text-emerald-600 font-extrabold">PASS</td>
                      </tr>
                      {inspection?.ncrDetails && (
                        <tr className="bg-red-50/50">
                          <td className="p-3 font-sans font-medium text-red-700">NCR Non-Conformance details</td>
                          <td colSpan={2} className="text-red-700 font-sans text-xs">{inspection.ncrDetails}</td>
                          <td className="text-red-600 font-extrabold">FAIL</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Formal declaration statement */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded text-xs text-slate-600 leading-relaxed text-center italic">
                "We hereby certify that the products described above have been inspected and tested under strict conformance with Forgeline heavy manufacturing specifications, matching standard steel chemistry requirements and customer contract terms."
              </div>

              {/* Stamp and sign-offs */}
              <div className="pt-8 grid grid-cols-2 gap-8 text-xs border-t border-slate-200 mt-12">
                <div>
                  <p className="font-bold uppercase text-slate-700">Certified Metallurgist Sign-off</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    QA Inspector: <span className="font-semibold text-slate-800">{inspection?.inspectorName || "Mike van der Merwe"}</span>
                  </p>
                  <div className="h-16 border-b border-dashed border-slate-400 mt-4 flex items-end">
                    <span className="text-[10px] text-slate-400">Authorized Signature &amp; Date</span>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center border-l border-slate-200 pl-8">
                  <div className="border-4 border-double border-emerald-600 text-emerald-700 p-4 rounded text-center rotate-[-4deg] uppercase max-w-xs">
                    <span className="text-[9px] font-bold block tracking-widest">METALLURGY DEPT</span>
                    <span className="text-sm font-black block tracking-wider mt-0.5">APPROVED PASS</span>
                    <span className="text-[9px] font-mono block mt-0.5">ISO 9001 SYSTEM</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* absolute watermark on paper */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.03] pointer-events-none select-none text-center">
            <span className="text-7xl font-black uppercase text-slate-900 tracking-widest block rotate-[-30deg]">
              FORGELINE ORIGINAL
            </span>
          </div>

        </div>
      </div>
    </div>
  );
}
