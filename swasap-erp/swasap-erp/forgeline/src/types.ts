export interface User {
  id: string;
  name: string;
  email: string;
  role: 'operator' | 'manager' | 'admin';
  department?: string;
  status: 'active' | 'disabled' | 'locked';
  trialStartDate?: string;
  trialExpiryDate?: string;
  firstLoginAt?: string;
  productKey?: string;
  permissions?: string[]; // e.g. ["RECEIVE_STOCKS", "EDIT_STAGE"]
  createdAt: string;
}

export interface LicenseKey {
  id: string;
  key: string;
  type: 'single' | 'multi' | 'permanent' | 'annual';
  status: 'active' | 'suspended' | 'expired' | 'unused';
  assignedToUser?: string;
  expiryDate?: string;
  createdAt: string;
  activationCount: number;
  maxActivations: number;
}

export interface BloomStock {
  id: string;
  bloomNumber: string;
  castNumber: string;
  heatNumber: string;
  materialType: string;
  materialDescription: string;
  productType: string;
  grade: string;
  diameter: number;
  length: number;
  originalWeight: number;
  quantity: number;
  availableQuantity: number;
  allocatedQuantity: number;
  consumedQuantity: number;
  supplier: string;
  dateReceived: string;
  warehouse: string;
  storageLocation: string;
  barcode: string;
  qrCode: string;
  enteredBy: string;
  status: 'In Stock' | 'Partially Allocated' | 'Fully Consumed';
}

export interface RouteCard {
  id: string;
  routeCardNumber: string; // e.g. RC-2026-0001
  jobNumber: string; // e.g. JB-2026-0001
  productionOrderNumber: string; // e.g. PO-2026-0001
  product: string;
  bomId?: string;
  materialId?: string; // Linked BloomStock
  customer: string;
  quantity: number;
  targetDate: string;
  processSequence: string[]; // Custom array of stages, e.g. ["Cutting", "Forging", "Machining", "Inspection", "Dispatch"]
  currentStage: string; // e.g. "Forging"
  status: 'Planned' | 'Waiting' | 'Released' | 'In Progress' | 'On Hold' | 'Completed' | 'Cancelled';
  priority: 'Urgent' | 'High' | 'Normal' | 'Low';
  operator: string;
  rejectsCount: number;
  progressUnits: number; // units completed in current stage or overall
  createdAt: string;
  enteredBy: string;
}

export interface StageHistory {
  id: string;
  routeCardId: string;
  stageName: string;
  operator: string;
  machine: string;
  startTime: string;
  finishTime: string;
  quantityReceived: number;
  quantityCompleted: number;
  rejectQuantity: number;
  rejectReason?: string;
  comments?: string;
  status: string;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  itemCode: string;
  productType: string;
  stockQuantity: number;
  warehouse: string;
  location: string;
  batchNumber: string;
  unitCost: number;
  purchaseDate: string;
  supplier: string;
  status: 'In Stock' | 'Low Stock' | 'Reorder Needed' | 'Out of Stock';
}

export interface QualityInspection {
  id: string;
  routeCardId: string;
  routeCardNumber: string;
  stageName: string;
  inspectorName: string;
  dimensions: string; // JSON or text, e.g. "Diameter: 120mm, Length: 850mm"
  hardness: string; // e.g. "250 HB"
  result: 'pass' | 'fail';
  photos?: string; // Base64 or URL
  ncrDetails?: string;
  correctiveActions?: string;
  createdAt: string;
}

export interface DispatchRecord {
  id: string;
  routeCardId: string;
  routeCardNumber: string;
  deliveryNoteNumber: string;
  packingListNumber: string;
  shippingLabel: string;
  courierTracking: string;
  customer: string;
  quantityDispatched: number;
  dateDispatched: string;
  recipientName?: string;
}

export interface AllocationRecord {
  id: string;
  bloomId: string;
  bloomNumber: string;
  routeCardId: string;
  routeCardNumber: string;
  quantityAllocated: number;
  allocatedBy: string;
  allocatedAt: string;
}

export interface MaterialMovement {
  id: string;
  movementNumber: string; // e.g. MVT-10001
  dateTime: string;
  user: string;
  itemId: string; // bloomId, billetId, or routeCardId
  itemType: 'bloom' | 'billet' | 'route_card' | 'axle';
  itemCode: string; // Bloom Number, Billet Serial, or Route Card Number
  previousStage: string;
  newStage: string;
  machine?: string;
  quantity: number;
  comments?: string;
}

export interface AxleSubmissionItem {
  lineNumber: number;
  serialNumber: string;
  castNumber: string;
}

export interface Submission {
  id: string;
  submissionNumber: number; // sequential, starting e.g. at 13080
  date: string;
  contractNumber: string;
  orderNumber: string;
  customer: string;
  customerDepot?: string;
  drawingNumber: string;
  quantityOrdered: number;
  previouslyPassed: number;
  passedToday: number;
  totalPassedToDate: number;
  swasapContractNumber: string;
  axles: AxleSubmissionItem[];
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Printed' | 'Emailed' | 'Closed';
  qcApproval?: {
    approved: boolean;
    name: string;
    date: string;
    signature?: string;
  };
  independentApproval?: {
    approved: boolean;
    name: string;
    date: string;
    signature?: string;
  };
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface MasterConfig {
  departments: string[];
  industries: string[];
  productTypes: string[];
  materialGrades: string[];
  suppliers: string[];
  customers: string[];
  machines: string[];
  workCentres: string[];
  warehouses: string[];
  rejectReasons: string[];
  productionStages: string[];
}
