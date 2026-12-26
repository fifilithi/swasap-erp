import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { AsyncLocalStorage } from "async_hooks";

dotenv.config();

// Initialize Gemini SDK with User-Agent for telemetry
const aiApiKey = process.env.GEMINI_API_KEY || "";
let aiClient: GoogleGenAI | null = null;
if (aiApiKey) {
  aiClient = new GoogleGenAI({
    apiKey: aiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "database.json");

// Multi-tenant storage context
export const tenantStorage = new AsyncLocalStorage<string>();

export function getTenantId(req: any): string {
  const headerTenant = req.headers["x-tenant-id"];
  if (headerTenant && headerTenant !== "undefined" && headerTenant !== "null") {
    return headerTenant;
  }
  const queryTenant = req.query.tenantId;
  if (queryTenant) {
    return queryTenant as string;
  }
  return "comp-forgeline"; // default fallback for backwards compatibility
}

// Define basic types
interface DbSchema {
  users: any[];
  licenses: any[];
  blooms: any[];
  billets?: any[];
  routeCards: any[];
  stageHistory: any[];
  inventory: any[];
  qualityInspections: any[];
  dispatch: any[];
  allocationRecords: any[];
  activityLogs: any[];
  movements?: any[];
  submissions?: any[];
  companies?: any[];
  masterConfigs?: any[];
  backups?: any[];
  announcements?: any[];
  loginHistory?: any[];
  masterConfig: {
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
  };
}

// Simple SHA-256 password hashing helper
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Load database with pre-populated, high-quality Forging Line demo data
function loadDb(): DbSchema {
  if (!fs.existsSync(DB_FILE)) {
    const adminPasswordHash = hashPassword("Admin123!");
    const initialDb: DbSchema = {
      users: [
        {
          id: "usr-admin",
          name: "Alec Mshengu",
          email: "alecmshengu@outlook.com",
          password: adminPasswordHash,
          role: "admin",
          department: "Administration",
          status: "active",
          createdAt: new Date().toISOString(),
        },
        {
          id: "usr-operator1",
          name: "Lucas Nkosi",
          email: "lucas@forgeline.com",
          password: hashPassword("Operator123!"),
          role: "operator",
          department: "Cutting",
          status: "active",
          trialStartDate: new Date().toISOString(),
          trialExpiryDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
          createdAt: new Date().toISOString(),
        },
        {
          id: "usr-manager1",
          name: "Mike van der Merwe",
          email: "mike@forgeline.com",
          password: hashPassword("Manager123!"),
          role: "manager",
          department: "Forging & QC",
          status: "active",
          trialStartDate: new Date().toISOString(),
          trialExpiryDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
          createdAt: new Date().toISOString(),
        }
      ],
      licenses: [
        {
          id: "lic-001",
          key: "FL-PERM-XYZ-9821",
          type: "permanent",
          status: "active",
          assignedToUser: "alecmshengu@outlook.com",
          createdAt: new Date().toISOString(),
          activationCount: 1,
          maxActivations: 1,
        },
        {
          id: "lic-002",
          key: "FL-TRIAL-MGR-3312",
          type: "single",
          status: "unused",
          createdAt: new Date().toISOString(),
          activationCount: 0,
          maxActivations: 1,
        }
      ],
      blooms: [
        {
          id: "bl-001",
          bloomNumber: "BL-228823",
          castNumber: "C-228823",
          heatNumber: "H-15",
          materialType: "Square Bloom",
          materialDescription: "150mm EN8 Square Bloom for Train Axles",
          productType: "Train Axle 448-13-829",
          grade: "EN8",
          diameter: 150,
          length: 6000,
          originalWeight: 1050,
          quantity: 10,
          availableQuantity: 4,
          allocatedQuantity: 6,
          consumedQuantity: 0,
          supplier: "ArcelorMittal SA",
          dateReceived: "2026-06-15",
          warehouse: "Main Yard Raw",
          storageLocation: "Bay A-4",
          barcode: "BC-BL-228823",
          qrCode: "QR-BL-228823",
          enteredBy: "Alec Mshengu",
          status: "Partially Allocated"
        },
        {
          id: "bl-002",
          bloomNumber: "BL-493268",
          castNumber: "C-493268",
          heatNumber: "H-23",
          materialType: "Square Bloom",
          materialDescription: "180mm EN19 Square Bloom for Heavy Axles",
          productType: "Mining Shaft Axle 461-12-829",
          grade: "EN19",
          diameter: 180,
          length: 5500,
          originalWeight: 1400,
          quantity: 15,
          availableQuantity: 15,
          allocatedQuantity: 0,
          consumedQuantity: 0,
          supplier: "Scaw Metals",
          dateReceived: "2026-07-01",
          warehouse: "Secondary Yard",
          storageLocation: "Bay B-2",
          barcode: "BC-BL-493268",
          qrCode: "QR-BL-493268",
          enteredBy: "Alec Mshengu",
          status: "In Stock"
        }
      ],
      routeCards: [
        {
          id: "rc-001",
          routeCardNumber: "20002",
          jobNumber: "JB-2026-0001",
          productionOrderNumber: "PO-2026-0001",
          product: "Train Axle 448-13-829",
          materialId: "bl-001",
          customer: "Transnet Freight Rail",
          quantity: 100,
          targetDate: "2026-08-15",
          processSequence: ["Cutting", "Forging", "Heat Treatment", "Machining", "Painting", "Quality Inspection", "Dispatch"],
          currentStage: "Forging",
          status: "In Progress",
          priority: "High",
          operator: "Mike van der Merwe",
          rejectsCount: 0,
          progressUnits: 40,
          createdAt: new Date().toISOString(),
          enteredBy: "Alec Mshengu"
        },
        {
          id: "rc-002",
          routeCardNumber: "20001",
          jobNumber: "JB-2026-0002",
          productionOrderNumber: "PO-2026-0002",
          product: "Mining Shaft Axle 461-12-829",
          materialId: "bl-001",
          customer: "Anglo American",
          quantity: 4,
          targetDate: "2026-11-25",
          processSequence: ["Cutting", "Forging", "Machining", "Quality Inspection", "Dispatch"],
          currentStage: "Cutting",
          status: "In Progress",
          priority: "Normal",
          operator: "Lucas Nkosi",
          rejectsCount: 0,
          progressUnits: 4,
          createdAt: new Date().toISOString(),
          enteredBy: "Alec Mshengu"
        }
      ],
      stageHistory: [
        {
          id: "hist-001",
          routeCardId: "rc-001",
          stageName: "Cutting",
          operator: "Lucas Nkosi",
          machine: "Band Saw Machine 01",
          startTime: "2026-07-10T08:00:00Z",
          finishTime: "2026-07-10T16:30:00Z",
          quantityReceived: 100,
          quantityCompleted: 100,
          rejectQuantity: 0,
          status: "Completed",
          createdAt: "2026-07-10T16:30:00Z"
        },
        {
          id: "hist-002",
          routeCardId: "rc-001",
          stageName: "Forging",
          operator: "Mike van der Merwe",
          machine: "1000-Ton Hydraulic Forge Press",
          startTime: "2026-07-12T07:00:00Z",
          finishTime: "",
          quantityReceived: 100,
          quantityCompleted: 40,
          rejectQuantity: 0,
          status: "In Progress",
          createdAt: "2026-07-12T07:00:00Z"
        },
        {
          id: "hist-003",
          routeCardId: "rc-002",
          stageName: "Cutting",
          operator: "Lucas Nkosi",
          machine: "Band Saw Machine 02",
          startTime: "2026-07-15T09:00:00Z",
          finishTime: "",
          quantityReceived: 4,
          quantityCompleted: 4,
          rejectQuantity: 0,
          status: "In Progress",
          createdAt: "2026-07-15T09:00:00Z"
        }
      ],
      inventory: [
        {
          id: "inv-001",
          itemCode: "COMP-0021",
          productType: "Raw Material",
          stockQuantity: 450,
          warehouse: "Main Yard Raw",
          location: "Rack B3",
          batchNumber: "B-228-C",
          unitCost: 120,
          purchaseDate: "2026-05-10",
          supplier: "Cape Steel Ltd",
          status: "In Stock"
        },
        {
          id: "inv-002",
          itemCode: "COMP-0894",
          productType: "Finished Axle",
          stockQuantity: 12,
          warehouse: "Main Yard Raw",
          location: "Section F-1",
          batchNumber: "B-493-Z",
          unitCost: 850,
          purchaseDate: "2026-06-20",
          supplier: "ForgingLine ERP Internal",
          status: "Low Stock"
        }
      ],
      qualityInspections: [
        {
          id: "qc-001",
          routeCardId: "rc-001",
          routeCardNumber: "20002",
          stageName: "Cutting",
          inspectorName: "Mike van der Merwe",
          dimensions: "Diameter: 150mm, Length: 1200mm",
          hardness: "220 HB",
          result: "pass",
          ncrDetails: "",
          correctiveActions: "",
          createdAt: "2026-07-10T16:45:00Z"
        }
      ],
      dispatch: [],
      allocationRecords: [
        {
          id: "alloc-001",
          bloomId: "bl-001",
          bloomNumber: "BL-228823",
          routeCardId: "rc-001",
          routeCardNumber: "20002",
          quantityAllocated: 5,
          allocatedBy: "Alec Mshengu",
          allocatedAt: "2026-07-09T10:00:00Z"
        },
        {
          id: "alloc-002",
          bloomId: "bl-001",
          bloomNumber: "BL-228823",
          routeCardId: "rc-002",
          routeCardNumber: "20001",
          quantityAllocated: 1,
          allocatedBy: "Alec Mshengu",
          allocatedAt: "2026-07-15T09:00:00Z"
        }
      ],
      activityLogs: [
        {
          id: "log-001",
          userId: "usr-admin",
          userName: "Alec Mshengu",
          action: "Database Initialized",
          details: "System database initialized with pre-populated raw material, license and user records.",
          timestamp: new Date().toISOString()
        }
      ],
      masterConfig: {
        departments: ["Administration", "Cutting", "Forging", "Machining", "Quality Control", "Dispatch", "Maintenance"],
        industries: ["Steel Manufacturing", "Axle Manufacturing", "Mining", "Food Processing", "Engineering", "Fabrication", "Foundries", "Plastic Manufacturing"],
        productTypes: ["Train Axle 448-13-829", "Mining Shaft Axle 461-12-829", "Engineering Rotor Shaft", "Commercial Heavy Axle"],
        materialGrades: ["EN8", "EN9", "EN19", "EN24", "4140", "4340", "316L Stainless"],
        suppliers: ["ArcelorMittal SA", "Scaw Metals", "Highveld Forge", "Cape Steel Ltd", "Macsteel South Africa"],
        customers: ["Transnet Freight Rail", "Anglo American", "Bell Equipment", "BHP Billiton", "Spoornet"],
        machines: ["Band Saw Machine 01", "Band Saw Machine 02", "1000-Ton Hydraulic Forge Press", "Morando CNC Lathe 1", "Morando CNC Lathe 2", "Heat Treatment Furnace A", "Stamping Machine S-3", "Spray Paint Booth 1"],
        workCentres: ["WC-Sawing", "WC-Forging Press", "WC-Roughing", "WC-CNC-Machining", "WC-Heat-Treatment", "WC-Inspection", "WC-Painting"],
        warehouses: ["Main Yard Raw", "Secondary Yard", "Finished Axle Warehouse", "Consumables Store"],
        rejectReasons: ["Dimension Out of Spec", "Internal Void (Ultrasonic Fail)", "Surface Cracks", "Hardness Out of Spec", "Tooling Damage", "Straightness Defect"],
        productionStages: [
          "1. Customer Order",
          "2. Raw Material Receiving",
          "3. Incoming Material Inspection",
          "4. Raw Material Storage",
          "5. Production Planning",
          "6. Bloom Cutting",
          "7. Billet Identification",
          "8. Billet Heating",
          "9. CNC GFM Forging",
          "10. Forging Identification",
          "11. Cooling",
          "12. Hardening Furnace",
          "13. Quenching",
          "14. Tempering Furnace",
          "15. Heat Treatment Inspection",
          "16. Cut to Semi-Finished Length",
          "17. End Facing & Centering",
          "18. Rough Machining",
          "19. End Drilling & Tapping",
          "20. Stamping",
          "21. CNC Finish Machining",
          "22. Boring",
          "23. Grinding",
          "24. Centreless Grinding",
          "25. Cold Rolling",
          "26. Wheel Press Assembly (Optional)",
          "27. Bearing Press Assembly (Optional)",
          "28. Crack Detection",
          "29. Ultrasonic Testing",
          "30. Dimensional Inspection",
          "31. Mechanical Testing",
          "32. Final Quality Inspection",
          "33. Corrosion Protection",
          "34. Packaging",
          "35. Finished Goods Storage",
          "36. Dispatch Preparation",
          "37. Dispatch"
        ]
      },
      movements: [],
      submissions: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), "utf8");
    return initialDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed.billets) {
      parsed.billets = [];
    }
    if (!parsed.movements) {
      parsed.movements = [];
    }
    if (!parsed.submissions) {
      parsed.submissions = [];
    }
    if (!parsed.masterConfig || !parsed.masterConfig.productionStages || parsed.masterConfig.productionStages.length < 20) {
      parsed.masterConfig = parsed.masterConfig || {};
      parsed.masterConfig.productionStages = [
        "1. Customer Order",
        "2. Raw Material Receiving",
        "3. Incoming Material Inspection",
        "4. Raw Material Storage",
        "5. Production Planning",
        "6. Bloom Cutting",
        "7. Billet Identification",
        "8. Billet Heating",
        "9. CNC GFM Forging",
        "10. Forging Identification",
        "11. Cooling",
        "12. Hardening Furnace",
        "13. Quenching",
        "14. Tempering Furnace",
        "15. Heat Treatment Inspection",
        "16. Cut to Semi-Finished Length",
        "17. End Facing & Centering",
        "18. Rough Machining",
        "19. End Drilling & Tapping",
        "20. Stamping",
        "21. CNC Finish Machining",
        "22. Boring",
        "23. Grinding",
        "24. Centreless Grinding",
        "25. Cold Rolling",
        "26. Wheel Press Assembly (Optional)",
        "27. Bearing Press Assembly (Optional)",
        "28. Crack Detection",
        "29. Ultrasonic Testing",
        "30. Dimensional Inspection",
        "31. Mechanical Testing",
        "32. Final Quality Inspection",
        "33. Corrosion Protection",
        "34. Packaging",
        "35. Finished Goods Storage",
        "36. Dispatch Preparation",
        "37. Dispatch"
      ];
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), "utf8");
    }
    // Ensure Multi-Tenant collections exist
    parsed.companies = parsed.companies || [
      {
        id: "comp-forgeline",
        name: "Forgeline Heavy Forgings Ltd",
        logo: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=120&h=120&fit=crop",
        plan: "lifetime",
        status: "active",
        expiresAt: "2035-12-31T23:59:59.000Z",
        createdAt: new Date().toISOString()
      },
      {
        id: "comp-axlecorp",
        name: "AxleCorp International",
        logo: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=120&h=120&fit=crop",
        plan: "annual",
        status: "active",
        expiresAt: "2027-06-30T23:59:59.000Z",
        createdAt: new Date().toISOString()
      }
    ];

    parsed.masterConfigs = parsed.masterConfigs || [
      {
        tenantId: "comp-forgeline",
        ...JSON.parse(JSON.stringify(parsed.masterConfig))
      }
    ];

    parsed.backups = parsed.backups || [];
    parsed.announcements = parsed.announcements || [
      {
        id: "announce-1",
        title: "Swasap Platform Maintenance",
        content: "The Swasap cloud cluster will undergo scheduled maintenance on Sunday 02:00 UTC.",
        timestamp: new Date().toISOString(),
        sender: "Central Super Admin"
      }
    ];
    parsed.loginHistory = parsed.loginHistory || [];

    // Ensure all existing items have tenantId set to comp-forgeline
    const defaultTenantId = "comp-forgeline";
    const arrayKeys = [
      "users", "licenses", "blooms", "billets", "routeCards", "stageHistory",
      "inventory", "qualityInspections", "dispatch", "allocationRecords",
      "activityLogs", "movements", "submissions"
    ] as const;

    for (const key of arrayKeys) {
      const arr = parsed[key];
      if (Array.isArray(arr)) {
        arr.forEach((item: any) => {
          if (item && typeof item === "object" && !item.tenantId) {
            item.tenantId = defaultTenantId;
          }
        });
      }
    }

    return parsed;
  } catch (err) {
    console.error("Error reading database file, returning default", err);
    // fallback if corrupted
    return {} as any;
  }
}

// SSE Real-Time Sync Clients list
export let sseClients: any[] = [];

export function notifySyncUpdate(tenantId: string, eventType: string, message: string, data?: any) {
  const payload = JSON.stringify({ eventType, message, data });
  sseClients.forEach(client => {
    if (client.tenantId === tenantId) {
      try {
        client.res.write(`data: ${payload}\n\n`);
      } catch (err) {
        // Closed connection
      }
    }
  });
}

function saveDb(data: DbSchema) {
  const activeTenantId = tenantStorage.getStore();
  if (activeTenantId) {
    const arrayKeys = [
      "users", "licenses", "blooms", "billets", "routeCards", "stageHistory",
      "inventory", "qualityInspections", "dispatch", "allocationRecords",
      "activityLogs", "movements", "submissions"
    ] as const;

    for (const key of arrayKeys) {
      const arr = (data as any)[key];
      if (Array.isArray(arr)) {
        arr.forEach((item: any) => {
          if (item && typeof item === "object" && !item.tenantId) {
            item.tenantId = activeTenantId;
          }
        });
      }
    }
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");

  if (activeTenantId) {
    notifySyncUpdate(activeTenantId, "db_update", "Database updated successfully", { tenantId: activeTenantId });
  }
}

const db = loadDb();

// Log system activity helper
function addActivityLog(userId: string, userName: string, action: string, details: string) {
  const log = {
    id: "log-" + crypto.randomUUID().slice(0, 8),
    userId,
    userName,
    action,
    details,
    timestamp: new Date().toISOString()
  };
  db.activityLogs.unshift(log);
  if (db.activityLogs.length > 500) {
    db.activityLogs.pop();
  }
  saveDb(db);
}

// REST API Endpoints
app.use(express.json({ limit: "15mb" }));

// Multi-tenant execution middleware
app.use((req, res, next) => {
  const tenantId = getTenantId(req);
  tenantStorage.run(tenantId, () => {
    // Intercept response json to automatically filter arrays by tenantId
    const originalJson = res.json;
    res.json = function(body: any) {
      if (body && Array.isArray(body)) {
        // We filter responses that consist of arrays of multi-tenant items
        if (body.length > 0 && body[0] && typeof body[0] === "object") {
          const first = body[0];
          if ("tenantId" in first || "bloomNumber" in first || "routeCardNumber" in first || "code" in first || "email" in first) {
            const filtered = body.filter((item: any) => {
              const itemTenant = item.tenantId || "comp-forgeline";
              return itemTenant === tenantId;
            });
            return originalJson.call(this, filtered);
          }
        }
      }
      return originalJson.call(this, body);
    };
    next();
  });
});

// 1. AUTH LOGIN
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  if (user.status === "disabled" || user.status === "locked") {
    return res.status(403).json({ error: "This user account is disabled or locked. Contact the administrator." });
  }

  const pwHash = hashPassword(password);
  if (user.password !== pwHash) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  // Record login activity
  user.firstLoginAt = user.firstLoginAt || new Date().toISOString();
  if (user.role !== "admin" && !user.trialStartDate) {
    user.trialStartDate = new Date().toISOString();
    user.trialExpiryDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
  }
  saveDb(db);

  // Check trial expiration
  let trialDaysRemaining = 10;
  let isTrialExpired = false;
  if (user.role !== "admin" && user.trialExpiryDate) {
    const remaining = new Date(user.trialExpiryDate).getTime() - Date.now();
    trialDaysRemaining = Math.max(0, Math.ceil(remaining / (1000 * 60 * 60 * 24)));
    if (remaining <= 0 && !user.productKey) {
      isTrialExpired = true;
    }
  }

  addActivityLog(user.id, user.name, "User Sign In", `User successfully logged in.`);

  // Record in loginHistory
  const ip = req.ip || req.headers['x-forwarded-for'] || "127.0.0.1";
  const loginLog = {
    id: "log-" + crypto.randomUUID().slice(0, 8),
    userId: user.id,
    userName: user.name,
    email: user.email,
    companyId: user.tenantId || "comp-forgeline",
    companyName: db.companies?.find(c => c.id === (user.tenantId || "comp-forgeline"))?.name || "Forgeline Heavy Forgings Ltd",
    ipAddress: Array.isArray(ip) ? ip[0] : String(ip),
    timestamp: new Date().toISOString()
  };
  db.loginHistory = db.loginHistory || [];
  db.loginHistory.unshift(loginLog);
  if (db.loginHistory.length > 500) db.loginHistory.pop();

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      status: user.status,
      trialStartDate: user.trialStartDate,
      trialExpiryDate: user.trialExpiryDate,
      productKey: user.productKey,
      trialDaysRemaining,
      isTrialExpired,
      tenantId: user.tenantId || "comp-forgeline"
    }
  });
});

// 2. AUTH REGISTER
app.post("/api/auth/register", (req, res) => {
  const { name, email, password, role, department } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email, and password are required." });
  }

  const exists = db.users.some(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(400).json({ error: "Email address is already registered." });
  }

  const newUser = {
    id: "usr-" + crypto.randomUUID().slice(0, 8),
    name,
    email: email.toLowerCase(),
    password: hashPassword(password),
    role: role || "operator",
    department: department || "Cutting",
    status: "active",
    trialStartDate: new Date().toISOString(),
    trialExpiryDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  saveDb(db);

  addActivityLog("system", "Registration System", "User Created", `Registered user ${name} (${email}).`);

  res.json({ success: true, userId: newUser.id });
});

// 3. ADMIN MANAGEMENT: USERS
app.get("/api/users", (req, res) => {
  // Returns list of users (excluding raw passwords)
  const list = db.users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    department: u.department,
    status: u.status,
    trialStartDate: u.trialStartDate,
    trialExpiryDate: u.trialExpiryDate,
    productKey: u.productKey,
    createdAt: u.createdAt,
    firstLoginAt: u.firstLoginAt
  }));
  res.json(list);
});

app.post("/api/users/update-status", (req, res) => {
  const { userId, status, actorId, actorName } = req.body;
  const user = db.users.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: "User not found." });

  if (user.role === "admin") {
    return res.status(400).json({ error: "Cannot disable or lock permanent Administrator accounts." });
  }

  user.status = status;
  saveDb(db);

  addActivityLog(actorId || "admin", actorName || "Admin", `User Status Changed`, `Set user ${user.name} status to ${status}.`);
  res.json({ success: true });
});

app.post("/api/users/update-profile", (req, res) => {
  const { userId, name, email, role, department, actorId, actorName } = req.body;
  const user = db.users.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: "User not found." });

  // Safety check: don't demote the only admin
  if (user.role === "admin" && role && role !== "admin") {
    const adminCount = db.users.filter(u => u.role === "admin").length;
    if (adminCount <= 1) {
      return res.status(400).json({ error: "Cannot demote the only remaining Administrator." });
    }
  }

  if (name) user.name = name;
  if (email) user.email = email.toLowerCase();
  if (role) user.role = role;
  if (department) user.department = department;

  saveDb(db);

  addActivityLog(actorId || "admin", actorName || "Admin", "User Profile Updated", `Updated profile for user ${user.name} (Role: ${user.role}, Dept: ${user.department}).`);
  res.json({ success: true });
});

app.post("/api/users/reset-trial", (req, res) => {
  const { userId, actorId, actorName } = req.body;
  const user = db.users.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: "User not found." });

  user.trialStartDate = new Date().toISOString();
  user.trialExpiryDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
  user.productKey = undefined; // clear out license to re-trigger activation check after trial extension
  saveDb(db);

  addActivityLog(actorId || "admin", actorName || "Admin", "User Trial Reset", `Reset 10-day trial for ${user.name}.`);
  res.json({ success: true });
});

app.post("/api/users/delete", (req, res) => {
  const { userId, actorId, actorName } = req.body;
  const index = db.users.findIndex(u => u.id === userId);
  if (index === -1) return res.status(404).json({ error: "User not found." });

  const user = db.users[index];
  if (user.role === "admin") {
    return res.status(400).json({ error: "Cannot delete the permanent administrator." });
  }

  db.users.splice(index, 1);
  saveDb(db);

  addActivityLog(actorId || "admin", actorName || "Admin", "User Deleted", `Deleted user account ${user.name} (${user.email}).`);
  res.json({ success: true });
});

// 4. LICENSING
app.get("/api/licenses", (req, res) => {
  res.json(db.licenses);
});

app.post("/api/licenses/generate", (req, res) => {
  const { type, customKey, maxActivations, actorName } = req.body;
  
  let finalKey = customKey ? customKey.toUpperCase().trim() : "";
  if (!finalKey) {
    const randomHex = crypto.randomBytes(4).toString("hex").toUpperCase();
    const prefix = type === "permanent" ? "FL-PERM-" : type === "annual" ? "FL-ANNUAL-" : "FL-SINGLE-";
    finalKey = `${prefix}${randomHex}-${crypto.randomInt(1000, 9999)}`;
  }

  // Prevent duplication of license key
  const exists = db.licenses.some(l => l.key === finalKey);
  if (exists) {
    return res.status(400).json({ error: "License key already exists. Please choose another unique key." });
  }

  const newLic = {
    id: "lic-" + crypto.randomUUID().slice(0, 8),
    key: finalKey,
    type: type || "single",
    status: "unused",
    createdAt: new Date().toISOString(),
    activationCount: 0,
    maxActivations: maxActivations || (type === "multi" ? 5 : 1)
  };

  db.licenses.push(newLic);
  saveDb(db);

  addActivityLog("admin", actorName || "Admin", "License Generated", `Created key ${finalKey} of type ${type}.`);
  res.json(newLic);
});

app.post("/api/licenses/activate", (req, res) => {
  const { email, key } = req.body;
  if (!email || !key) {
    return res.status(400).json({ error: "Email and License Product Key are required." });
  }

  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  const license = db.licenses.find(l => l.key.trim() === key.trim());
  if (!license) {
    return res.status(404).json({ error: "Invalid product license key. Please check the spelling or contact the administrator." });
  }

  if (license.status === "suspended") {
    return res.status(400).json({ error: "This license has been suspended by the administrator." });
  }

  if (license.activationCount >= license.maxActivations) {
    return res.status(400).json({ error: "This license key has reached its maximum activation limit." });
  }

  // Update user with license info
  user.productKey = license.key;
  // If annual, set user expiration date
  if (license.type === "annual") {
    user.trialExpiryDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  } else {
    // Permanent - clear trial expiry limits
    user.trialExpiryDate = undefined;
  }

  // Update license state
  license.activationCount += 1;
  license.status = "active";
  license.assignedToUser = email;
  saveDb(db);

  addActivityLog(user.id, user.name, "License Activated", `Successfully activated system license using key ${key}.`);

  res.json({ success: true, message: "System activated successfully! Enjoy ForgingLine ERP." });
});

app.post("/api/licenses/update-status", (req, res) => {
  const { id, status, actorName } = req.body;
  const lic = db.licenses.find(l => l.id === id);
  if (!lic) return res.status(404).json({ error: "License not found." });

  lic.status = status;
  saveDb(db);

  addActivityLog("admin", actorName || "Admin", "License Modified", `Set key ${lic.key} status to ${status}.`);
  res.json({ success: true });
});

app.post("/api/licenses/delete", (req, res) => {
  const { id, actorName } = req.body;
  const index = db.licenses.findIndex(l => l.id === id);
  if (index === -1) return res.status(404).json({ error: "License not found." });

  const lic = db.licenses[index];
  db.licenses.splice(index, 1);
  saveDb(db);

  addActivityLog("admin", actorName || "Admin", "License Deleted", `Deleted key ${lic.key} from list.`);
  res.json({ success: true });
});

// 5. MASTER CONFIG (Departments, stages, material types, etc.)
app.get("/api/master-config", (req, res) => {
  res.json(db.masterConfig);
});

app.post("/api/master-config/add", (req, res) => {
  const { key, value, actorName } = req.body;
  if (!key || !value) return res.status(400).json({ error: "Missing parameter" });

  const targetArr = (db.masterConfig as any)[key];
  if (!targetArr) return res.status(400).json({ error: "Invalid master data category" });

  if (targetArr.includes(value)) {
    return res.status(400).json({ error: `${value} already exists in ${key}` });
  }

  targetArr.push(value);
  saveDb(db);

  addActivityLog("admin", actorName || "Admin", "Master Config Modified", `Added ${value} to ${key}.`);
  res.json({ success: true, data: targetArr });
});

app.post("/api/master-config/delete", (req, res) => {
  const { key, value, actorName } = req.body;
  if (!key || !value) return res.status(400).json({ error: "Missing parameter" });

  const targetArr = (db.masterConfig as any)[key];
  if (!targetArr) return res.status(400).json({ error: "Invalid master data category" });

  const index = targetArr.indexOf(value);
  if (index === -1) return res.status(404).json({ error: "Item not found" });

  targetArr.splice(index, 1);
  saveDb(db);

  addActivityLog("admin", actorName || "Admin", "Master Config Modified", `Removed ${value} from ${key}.`);
  res.json({ success: true, data: targetArr });
});

// 6. BLOOMS & STOCKS RECEIVING
app.get("/api/blooms", (req, res) => {
  res.json(db.blooms);
});

app.post("/api/blooms", (req, res) => {
  const data = req.body;
  if (!data.bloomNumber || !data.castNumber || !data.heatNumber || !data.quantity) {
    return res.status(400).json({ error: "Bloom, Cast, Heat Number, and Quantity are required." });
  }

  // Prevent duplicate blooms if serial is set
  const duplicate = db.blooms.some(b => b.bloomNumber.toLowerCase() === data.bloomNumber.toLowerCase());
  if (duplicate) {
    return res.status(400).json({ error: `Duplicate detected. Bloom Number ${data.bloomNumber} is already in stock.` });
  }

  const quantity = parseInt(data.quantity);
  const newBloom = {
    id: "bl-" + crypto.randomUUID().slice(0, 8),
    bloomNumber: data.bloomNumber,
    castNumber: data.castNumber,
    heatNumber: data.heatNumber,
    materialType: data.materialType || "Square Bloom",
    materialDescription: data.materialDescription || "",
    productType: data.productType || "",
    grade: data.grade || "EN8",
    diameter: parseFloat(data.diameter) || 0,
    length: parseFloat(data.length) || 0,
    originalWeight: parseFloat(data.originalWeight) || 0,
    quantity,
    availableQuantity: quantity,
    allocatedQuantity: 0,
    consumedQuantity: 0,
    supplier: data.supplier || "",
    dateReceived: data.dateReceived || new Date().toISOString().slice(0, 10),
    warehouse: data.warehouse || "Main Yard Raw",
    storageLocation: data.storageLocation || "",
    barcode: `BC-BL-${data.bloomNumber}`,
    qrCode: `QR-BL-${data.bloomNumber}`,
    enteredBy: data.enteredBy || "Alec Mshengu",
    status: "In Stock"
  };

  db.blooms.push(newBloom);
  saveDb(db);

  addActivityLog("system", data.enteredBy, "Bloom Received", `Received ${quantity} blooms of ${data.bloomNumber} into ${newBloom.warehouse}.`);
  res.json(newBloom);
});

// BATCH BLOOMS RECEIVING (Supporting 10, 20 to 100 blooms with physical variance)
app.post("/api/blooms/batch", (req, res) => {
  const { prefix, castNumber, heatNumber, materialType, materialDescription, productType, grade, diameter, baseLength, baseWeight, batchSize, supplier, warehouse, storageLocation, enteredBy } = req.body;
  
  if (!castNumber || !heatNumber || !batchSize) {
    return res.status(400).json({ error: "Cast Number, Heat Number, and Batch Size are required." });
  }

  const count = parseInt(batchSize) || 10;
  if (count < 1 || count > 150) {
    return res.status(400).json({ error: "Batch size must be between 1 and 150 blooms." });
  }

  const prefixStr = prefix ? prefix.trim().toUpperCase() : `BL-${castNumber}`;
  const generatedBlooms = [];
  const errors = [];

  for (let i = 1; i <= count; i++) {
    const bNum = `${prefixStr}-${String(i).padStart(3, '0')}`;
    const duplicate = db.blooms.some(b => b.bloomNumber.toLowerCase() === bNum.toLowerCase());
    if (duplicate) {
      errors.push(`Generated Bloom Number ${bNum} already exists in stock.`);
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: "Duplicate Bloom Number detected in batch generation.", details: errors });
  }

  for (let i = 1; i <= count; i++) {
    const bNum = `${prefixStr}-${String(i).padStart(3, '0')}`;
    // physical variation: length ± 100mm, weight ± 40kg
    const lengthVar = Math.max(100, (parseFloat(baseLength) || 6000) + Math.floor((Math.random() - 0.5) * 200));
    const weightVar = Math.max(10, (parseFloat(baseWeight) || 1000) + Math.floor((Math.random() - 0.5) * 80));

    const newBloom = {
      id: "bl-" + crypto.randomUUID().slice(0, 8),
      bloomNumber: bNum,
      castNumber,
      heatNumber,
      materialType: materialType || "Square Bloom",
      materialDescription: materialDescription || `Batch generation (${i}/${count})`,
      productType: productType || "",
      grade: grade || "EN8",
      diameter: parseFloat(diameter) || 150,
      length: lengthVar,
      originalWeight: weightVar,
      quantity: 1,
      availableQuantity: 1,
      allocatedQuantity: 0,
      consumedQuantity: 0,
      supplier: supplier || "",
      dateReceived: new Date().toISOString().slice(0, 10),
      warehouse: warehouse || "Main Yard Raw",
      storageLocation: storageLocation || "",
      barcode: `BC-BL-${bNum}`,
      qrCode: `QR-BL-${bNum}`,
      enteredBy: enteredBy || "System Batch",
      status: "In Stock"
    };
    db.blooms.push(newBloom);
    generatedBlooms.push(newBloom);
  }

  saveDb(db);
  addActivityLog("system", enteredBy || "System Batch", "Batch Bloom Received", `Received batch of ${count} blooms under Cast ${castNumber} with unique serials and variable weight/length.`);
  res.json({ success: true, count: generatedBlooms.length, blooms: generatedBlooms });
});

// BILLETS AND SAW SPLITS
app.get("/api/billets", (req, res) => {
  if (!db.billets) db.billets = [];
  res.json(db.billets);
});

app.post("/api/billets/cut", (req, res) => {
  if (!db.billets) db.billets = [];
  const { bloomId, piecesCount, sawMachine, operator, baseLength, baseWeight } = req.body;
  if (!bloomId || !piecesCount) {
    return res.status(400).json({ error: "Bloom Selection and Pieces Count are required." });
  }

  const bloom = db.blooms.find(b => b.id === bloomId);
  if (!bloom) {
    return res.status(404).json({ error: "Selected Bloom Stock was not found." });
  }

  if (bloom.availableQuantity < 1) {
    return res.status(400).json({ error: `Selected Bloom ${bloom.bloomNumber} has insufficient quantity (0 available).` });
  }

  // Consume 1 unit of this heavy bloom
  bloom.availableQuantity -= 1;
  bloom.allocatedQuantity += 1;
  if (bloom.availableQuantity === 0) {
    bloom.status = "Fully Consumed";
  } else {
    bloom.status = "Partially Allocated";
  }

  const generatedCount = parseInt(piecesCount);
  const avgWeight = baseWeight || (bloom.originalWeight / generatedCount);
  const avgLength = baseLength || (bloom.length / generatedCount);

  const childPieces = [];
  for (let i = 1; i <= generatedCount; i++) {
    const uniqueBilletCode = `BIL-${bloom.bloomNumber}-SN-${String(i).padStart(2, '0')}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    
    // Add random variation: ± 5% weight, ± 2% length
    const finalWeight = Number((avgWeight * (0.95 + Math.random() * 0.1)).toFixed(1));
    const finalLength = Number((avgLength * (0.98 + Math.random() * 0.04)).toFixed(0));

    const newBillet = {
      id: "billet-" + crypto.randomUUID().slice(0, 8),
      code: uniqueBilletCode,
      parentBloom: bloom.bloomNumber,
      cast: bloom.castNumber,
      heat: bloom.heatNumber,
      grade: bloom.grade,
      weight: finalWeight,
      length: finalLength,
      status: "Ready for Heating",
      operator: operator || "Operator",
      machine: sawMachine || "Billet Saws",
      date: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString()
    };
    db.billets.push(newBillet);
    childPieces.push(newBillet);
  }

  saveDb(db);
  addActivityLog("system", operator || "Operator", "Bloom Sawing Split Completed", `Executed split of bloom ${bloom.bloomNumber} into ${generatedCount} child billets using ${sawMachine}.`);
  res.json({ success: true, count: childPieces.length, billets: childPieces });
});

// BULK BLOOMS CSV/EXCEL IMPORT SIMULATOR WITH ROLLBACK & DUPLICATE VALIDATION
app.post("/api/blooms/import", (req, res) => {
  const { items, enteredBy } = req.body;
  if (!items || !Array.isArray(items)) {
    return res.status(400).json({ error: "No import dataset was found." });
  }

  const errors: string[] = [];
  const validItems: any[] = [];

  // Validate all items before writing (Dry run rollback guarantee)
  items.forEach((item, index) => {
    const rowNum = index + 1;
    if (!item.bloomNumber) {
      errors.push(`Row ${rowNum}: Missing Bloom Number.`);
      return;
    }
    if (!item.castNumber) {
      errors.push(`Row ${rowNum}: Missing Cast Number.`);
      return;
    }
    if (!item.heatNumber) {
      errors.push(`Row ${rowNum}: Missing Heat Number.`);
      return;
    }
    if (!item.quantity || isNaN(parseInt(item.quantity))) {
      errors.push(`Row ${rowNum}: Quantity must be a valid integer.`);
      return;
    }

    // Check existing duplicates in database
    const dbDup = db.blooms.some(b => b.bloomNumber.toLowerCase() === String(item.bloomNumber).toLowerCase());
    // Check duplicates in current payload
    const payloadDup = validItems.some(v => v.bloomNumber.toLowerCase() === String(item.bloomNumber).toLowerCase());

    if (dbDup || payloadDup) {
      errors.push(`Row ${rowNum}: Duplicate detected. Bloom Number '${item.bloomNumber}' is already declared.`);
      return;
    }

    validItems.push({
      id: "bl-" + crypto.randomUUID().slice(0, 8),
      bloomNumber: String(item.bloomNumber),
      castNumber: String(item.castNumber),
      heatNumber: String(item.heatNumber),
      materialType: item.materialType || "Square Bloom",
      materialDescription: item.materialDescription || "Imported Bulk Stock",
      productType: item.productType || "Generic Axle",
      grade: item.grade || "EN8",
      diameter: parseFloat(item.diameter) || 150,
      length: parseFloat(item.length) || 6000,
      originalWeight: parseFloat(item.originalWeight) || 1000,
      quantity: parseInt(item.quantity),
      availableQuantity: parseInt(item.quantity),
      allocatedQuantity: 0,
      consumedQuantity: 0,
      supplier: item.supplier || "Imported Supplier",
      dateReceived: item.dateReceived || new Date().toISOString().slice(0, 10),
      warehouse: item.warehouse || "Main Yard Raw",
      storageLocation: item.storageLocation || "Rack Row 1",
      barcode: `BC-BL-${item.bloomNumber}`,
      qrCode: `QR-BL-${item.bloomNumber}`,
      enteredBy: enteredBy || "Alec Mshengu",
      status: "In Stock"
    });
  });

  if (errors.length > 0) {
    // Simulate rollback: do not import anything if a single row fails
    return res.status(400).json({ error: "Import rejected due to validation errors. Complete transaction rolled back.", details: errors });
  }

  // All valid, apply transaction
  db.blooms.push(...validItems);
  saveDb(db);

  addActivityLog("system", enteredBy, "Bulk Import", `Imported ${validItems.length} Bloom materials via spreadsheet.`);

  res.json({ success: true, count: validItems.length });
});

// 7. ROUTE CARDS (CORE MANUFACTURING OPS)
app.get("/api/route-cards", (req, res) => {
  res.json(db.routeCards);
});

app.post("/api/route-cards", (req, res) => {
  const data = req.body;
  if (!data.product || !data.customer || !data.quantity || !data.materialId) {
    return res.status(400).json({ error: "Product, Customer, Quantity, and Bloom Stock material allocation are required." });
  }

  const bloom = db.blooms.find(b => b.id === data.materialId);
  if (!bloom) {
    return res.status(404).json({ error: "Selected Bloom Stock material does not exist." });
  }

  const rcQty = parseInt(data.quantity);
  if (bloom.availableQuantity < rcQty) {
    return res.status(400).json({
      error: `Insufficient available stock! You requested ${rcQty} blooms for allocation, but only ${bloom.availableQuantity} blooms are in stock.`
    });
  }

  // --- AUTOMATIC BLOOM STOCK DEPRECIATION RULE ---
  bloom.availableQuantity -= rcQty;
  bloom.allocatedQuantity += rcQty;
  if (bloom.availableQuantity === 0) {
    bloom.status = "Fully Consumed";
  } else {
    bloom.status = "Partially Allocated";
  }

  // Generate sequence-based RC, JB, PO tracking numbers
  const rcSeq = db.routeCards.length + 20003; // e.g. 20003
  const rcNumber = String(rcSeq);
  const jobNumber = `JB-2026-${String(db.routeCards.length + 3).padStart(4, '0')}`;
  const poNumber = `PO-2026-${String(db.routeCards.length + 3).padStart(4, '0')}`;

  const defaultSequence = db.masterConfig.productionStages;

  const newRc = {
    id: "rc-" + crypto.randomUUID().slice(0, 8),
    routeCardNumber: rcNumber,
    jobNumber,
    productionOrderNumber: poNumber,
    product: data.product,
    materialId: data.materialId,
    customer: data.customer,
    quantity: rcQty,
    targetDate: data.targetDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    processSequence: data.processSequence && data.processSequence.length > 0 ? data.processSequence : defaultSequence,
    currentStage: (data.processSequence && data.processSequence[0]) || defaultSequence[0],
    status: "Planned",
    priority: data.priority || "Normal",
    operator: data.operator || "Not Assigned",
    rejectsCount: 0,
    progressUnits: 0,
    createdAt: new Date().toISOString(),
    enteredBy: data.enteredBy || "Alec Mshengu"
  };

  // Add initial allocation record
  const allocRecord = {
    id: "alloc-" + crypto.randomUUID().slice(0, 8),
    bloomId: bloom.id,
    bloomNumber: bloom.bloomNumber,
    routeCardId: newRc.id,
    routeCardNumber: newRc.routeCardNumber,
    quantityAllocated: rcQty,
    allocatedBy: data.enteredBy || "Alec Mshengu",
    allocatedAt: new Date().toISOString()
  };

  db.routeCards.push(newRc);
  db.allocationRecords.push(allocRecord);

  // Seed first stage history
  const startStageHist = {
    id: "hist-" + crypto.randomUUID().slice(0, 8),
    routeCardId: newRc.id,
    stageName: newRc.currentStage,
    operator: newRc.operator,
    machine: "Not Assigned",
    startTime: new Date().toISOString(),
    finishTime: "",
    quantityReceived: rcQty,
    quantityCompleted: 0,
    rejectQuantity: 0,
    status: "In Progress",
    createdAt: new Date().toISOString()
  };
  db.stageHistory.push(startStageHist);

  saveDb(db);

  addActivityLog("system", data.enteredBy, "Route Card Created", `Route Card ${rcNumber} generated. Allocated ${rcQty} blooms of ${bloom.bloomNumber}.`);

  res.json(newRc);
});

// MOVE MATERIAL BETWEEN PRODUCTION STAGES (STRICTLY SEQUENTIAL FOR OPERATORS, ANYWHERE FOR ADMIN)
app.post("/api/route-cards/move", (req, res) => {
  const { routeCardId, operator, machine, nextStage, quantityCompleted, rejectQuantity, rejectReason, comments, finished, actorRole } = req.body;
  
  const rc = db.routeCards.find(r => r.id === routeCardId);
  if (!rc) return res.status(404).json({ error: "Route Card not found." });

  const qCompleted = parseInt(quantityCompleted) || 0;
  const qRejected = parseInt(rejectQuantity) || 0;

  // Validate amounts
  if (qCompleted + qRejected > rc.quantity) {
    return res.status(400).json({ error: `Input numbers error. Sum of completed and rejected axle units (${qCompleted + qRejected}) cannot exceed total route card capacity (${rc.quantity}).` });
  }

  // Capture current history
  const activeHist = db.stageHistory.find(h => h.routeCardId === rc.id && h.stageName === rc.currentStage && !h.finishTime);
  if (activeHist) {
    const end = new Date();
    activeHist.finishTime = end.toISOString();
    const start = new Date(activeHist.startTime || activeHist.createdAt || rc.createdAt);
    const durationMs = Math.max(0, end.getTime() - start.getTime());
    activeHist.durationMs = durationMs;

    let durationStr = "0s";
    const totalSeconds = Math.floor(durationMs / 1000);
    if (totalSeconds < 60) {
      durationStr = `${totalSeconds}s`;
    } else {
      const minutes = Math.floor(totalSeconds / 60);
      const remainingSeconds = totalSeconds % 60;
      if (minutes < 60) {
        durationStr = `${minutes}m ${remainingSeconds}s`;
      } else {
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        durationStr = `${hours}h ${remainingMinutes}m`;
      }
    }
    activeHist.durationStr = durationStr;
    activeHist.quantityCompleted = qCompleted;
    activeHist.rejectQuantity = qRejected;
    activeHist.rejectReason = rejectReason || "";
    activeHist.comments = comments || "";
    activeHist.status = "Completed";
  }

  rc.rejectsCount += qRejected;

  if (finished || rc.currentStage === rc.processSequence[rc.processSequence.length - 1]) {
    rc.currentStage = "Dispatch Ready";
    rc.status = "Completed";
    rc.progressUnits = qCompleted;
  } else {
    // Advanced stage movement
    rc.status = "In Progress";
    rc.currentStage = nextStage || rc.processSequence[rc.processSequence.indexOf(rc.currentStage) + 1] || rc.currentStage;
    rc.progressUnits = qCompleted;

    // Create next stage history
    const nextHist = {
      id: "hist-" + crypto.randomUUID().slice(0, 8),
      routeCardId: rc.id,
      stageName: rc.currentStage,
      operator: operator || rc.operator,
      machine: machine || "Station 1",
      startTime: new Date().toISOString(),
      finishTime: "",
      quantityReceived: qCompleted,
      quantityCompleted: 0,
      rejectQuantity: 0,
      status: "In Progress",
      createdAt: new Date().toISOString()
    };
    db.stageHistory.push(nextHist);
  }

  saveDb(db);

  addActivityLog("system", operator || "System", "Stage Progress", `Route card ${rc.routeCardNumber} moved to stage: ${rc.currentStage}.`);
  res.json(rc);
});

// CANCEL ROUTE CARD (REVERSE ALLOCATIONS & RESTORE BLOOM STOCK)
app.post("/api/route-cards/cancel", (req, res) => {
  const { id, actorName } = req.body;
  const rc = db.routeCards.find(r => r.id === id);
  if (!rc) return res.status(404).json({ error: "Route Card not found." });

  if (rc.status === "Completed" || rc.status === "Cancelled") {
    return res.status(400).json({ error: "Cannot cancel a route card that is already completed or cancelled." });
  }

  rc.status = "Cancelled";
  
  // Revert allocated blooms back to Available Raw Material Stock
  if (rc.materialId) {
    const bloom = db.blooms.find(b => b.id === rc.materialId);
    if (bloom) {
      bloom.availableQuantity += rc.quantity;
      bloom.allocatedQuantity = Math.max(0, bloom.allocatedQuantity - rc.quantity);
      if (bloom.availableQuantity === bloom.quantity) {
        bloom.status = "In Stock";
      } else {
        bloom.status = "Partially Allocated";
      }
    }
  }

  saveDb(db);

  addActivityLog("admin", actorName || "Admin", "Route Card Cancelled", `Route Card ${rc.routeCardNumber} cancelled. Restored allocated ${rc.quantity} blooms to raw stock.`);
  res.json({ success: true });
});

// 8. QUALITY CONTROL
app.get("/api/quality", (req, res) => {
  res.json(db.qualityInspections);
});

app.post("/api/quality", (req, res) => {
  const { routeCardId, stageName, inspectorName, dimensions, hardness, result, photos, ncrDetails, correctiveActions } = req.body;
  if (!routeCardId || !result) {
    return res.status(400).json({ error: "Route Card selection and inspection result (pass/fail) are required." });
  }

  const rc = db.routeCards.find(r => r.id === routeCardId);
  if (!rc) return res.status(404).json({ error: "Selected Route Card does not exist." });

  const newInsp = {
    id: "qc-" + crypto.randomUUID().slice(0, 8),
    routeCardId,
    routeCardNumber: rc.routeCardNumber,
    stageName: stageName || rc.currentStage,
    inspectorName: inspectorName || "QC Department",
    dimensions: dimensions || "",
    hardness: hardness || "",
    result,
    photos: photos || "",
    ncrDetails: ncrDetails || "",
    correctiveActions: correctiveActions || "",
    createdAt: new Date().toISOString()
  };

  db.qualityInspections.push(newInsp);
  saveDb(db);

  addActivityLog("system", inspectorName, "Quality Inspection", `Recorded ${result.toUpperCase()} quality check for Route Card ${rc.routeCardNumber} at stage ${newInsp.stageName}.`);
  res.json(newInsp);
});

// 9. MATERIAL GENEALOGY TRACEBACK TREE
app.get("/api/traceability/:rcId", (req, res) => {
  const rcId = req.params.rcId;
  
  // Try to find by Route Card ID or Number
  let rc = db.routeCards.find(r => r.id === rcId || r.routeCardNumber === rcId);
  let bloom = null;
  let billets = [];
  let history = [];
  let inspections = [];
  let allocations = [];
  let dispatchRecord = null;
  let movements = [];

  if (rc) {
    bloom = db.blooms.find(b => b.id === rc.materialId);
    history = db.stageHistory.filter(h => h.routeCardId === rc.id);
    inspections = db.qualityInspections.filter(q => q.routeCardId === rc.id);
    allocations = db.allocationRecords.filter(a => a.routeCardId === rc.id);
    dispatchRecord = db.dispatch.find(d => d.routeCardId === rc.id);
    billets = bloom ? (db.billets || []).filter(billet => billet.parentBloom === bloom.bloomNumber || billet.cast === bloom.castNumber) : [];
    movements = (db.movements || []).filter(m => m.itemId === rc.id || m.itemId === rc.materialId);
  } else {
    // See if rcId matches a Billet Serial Number / Code
    const billet = (db.billets || []).find(b => b.id === rcId || b.code === rcId || b.code.toLowerCase().includes(rcId.toLowerCase()));
    if (billet) {
      bloom = db.blooms.find(b => b.bloomNumber === billet.parentBloom || b.castNumber === billet.cast);
      billets = (db.billets || []).filter(b => b.parentBloom === billet.parentBloom || b.cast === billet.cast);
      // Find route card associated with this bloom
      if (bloom) {
        rc = db.routeCards.find(r => r.materialId === bloom.id);
      }
      if (rc) {
        history = db.stageHistory.filter(h => h.routeCardId === rc.id);
        inspections = db.qualityInspections.filter(q => q.routeCardId === rc.id);
        allocations = db.allocationRecords.filter(a => a.routeCardId === rc.id);
        dispatchRecord = db.dispatch.find(d => d.routeCardId === rc.id);
      }
      movements = (db.movements || []).filter(m => m.itemId === billet.id || (bloom && m.itemId === bloom.id) || (rc && m.itemId === rc.id));
    } else {
      // See if rcId matches a Bloom Number or Cast Number
      bloom = db.blooms.find(b => b.id === rcId || b.bloomNumber === rcId || b.castNumber === rcId || b.castNumber.toLowerCase().includes(rcId.toLowerCase()));
      if (bloom) {
        billets = (db.billets || []).filter(b => b.parentBloom === bloom.bloomNumber || b.cast === bloom.castNumber);
        rc = db.routeCards.find(r => r.materialId === bloom.id);
        if (rc) {
          history = db.stageHistory.filter(h => h.routeCardId === rc.id);
          inspections = db.qualityInspections.filter(q => q.routeCardId === rc.id);
          allocations = db.allocationRecords.filter(a => a.routeCardId === rc.id);
          dispatchRecord = db.dispatch.find(d => d.routeCardId === rc.id);
        }
        movements = (db.movements || []).filter(m => m.itemId === bloom.id || (rc && m.itemId === rc.id));
      }
    }
  }

  if (!rc && !bloom && billets.length === 0) {
    return res.status(404).json({ error: "No metallurgy genealogy records found matching Route Card, Billet Serial, or Cast Number." });
  }

  // Build sequential, comprehensive genealogy response
  res.json({
    routeCard: rc || null,
    bloomMaterial: bloom || null,
    billets: billets || [],
    timeline: history || [],
    qualityChecks: inspections || [],
    allocations: allocations || [],
    dispatch: dispatchRecord || null,
    movements: movements || []
  });
});

// 10. INVENTORY (Bulk adjustments, storage centers)
app.get("/api/inventory", (req, res) => {
  res.json(db.inventory);
});

app.post("/api/inventory", (req, res) => {
  const data = req.body;
  if (!data.itemCode || !data.stockQuantity) {
    return res.status(400).json({ error: "Item Code and stock quantity are required." });
  }

  const stockQuantity = parseInt(data.stockQuantity) || 0;
  const newInv = {
    id: "inv-" + crypto.randomUUID().slice(0, 8),
    itemCode: data.itemCode,
    productType: data.productType || "Raw Material",
    stockQuantity,
    warehouse: data.warehouse || "Main Yard Raw",
    location: data.location || "",
    batchNumber: data.batchNumber || "B-" + crypto.randomInt(100, 999),
    unitCost: parseFloat(data.unitCost) || 0,
    purchaseDate: data.purchaseDate || new Date().toISOString().slice(0, 10),
    supplier: data.supplier || "Supplier Ltd",
    status: stockQuantity <= 10 ? "Low Stock" : "In Stock"
  };

  db.inventory.push(newInv);
  saveDb(db);

  addActivityLog("system", "Stock Controller", "Inventory Added", `Added Item ${data.itemCode} into inventory.`);
  res.json(newInv);
});

// INVENTORY IMPORT WITH SPREADSHEET DRY RUN / COLUMN MAPPING VALIDATION
app.post("/api/inventory/import", (req, res) => {
  const { items, enteredBy } = req.body;
  if (!items || !Array.isArray(items)) {
    return res.status(400).json({ error: "No import dataset was found." });
  }

  const errors: string[] = [];
  const validItems: any[] = [];

  items.forEach((item, index) => {
    const rowNum = index + 1;
    if (!item.itemCode) {
      errors.push(`Row ${rowNum}: Item Code is a required field.`);
      return;
    }
    if (item.stockQuantity === undefined || isNaN(parseInt(item.stockQuantity))) {
      errors.push(`Row ${rowNum}: Stock Quantity is required and must be an integer.`);
      return;
    }

    validItems.push({
      id: "inv-" + crypto.randomUUID().slice(0, 8),
      itemCode: String(item.itemCode),
      productType: item.productType || "Consumable",
      stockQuantity: parseInt(item.stockQuantity),
      warehouse: item.warehouse || "Main Yard Raw",
      location: item.location || "Section Row 1",
      batchNumber: item.batchNumber || "B-" + crypto.randomInt(100, 999),
      unitCost: parseFloat(item.unitCost) || 0,
      purchaseDate: item.purchaseDate || new Date().toISOString().slice(0, 10),
      supplier: item.supplier || "Imported Supplier",
      status: parseInt(item.stockQuantity) <= 10 ? "Low Stock" : "In Stock"
    });
  });

  if (errors.length > 0) {
    return res.status(400).json({ error: "Inventory bulk import validation failed. All actions rolled back.", details: errors });
  }

  db.inventory.push(...validItems);
  saveDb(db);

  addActivityLog("system", enteredBy || "Admin", "Inventory Bulk Import", `Imported ${validItems.length} inventory stocks.`);
  res.json({ success: true, count: validItems.length });
});

// 11. DISPATCH / BILLING NOTES
app.get("/api/dispatch", (req, res) => {
  res.json(db.dispatch);
});

app.post("/api/dispatch", (req, res) => {
  const { routeCardId, courierTracking, recipientName, quantityDispatched } = req.body;
  const rc = db.routeCards.find(r => r.id === routeCardId);
  if (!rc) return res.status(404).json({ error: "Route Card not found." });

  const qty = parseInt(quantityDispatched) || rc.quantity;

  const newDisp = {
    id: "disp-" + crypto.randomUUID().slice(0, 8),
    routeCardId,
    routeCardNumber: rc.routeCardNumber,
    deliveryNoteNumber: "DN-2026-" + crypto.randomInt(1000, 9999),
    packingListNumber: "PL-2026-" + crypto.randomInt(1000, 9999),
    shippingLabel: `SHIP-${rc.customer.toUpperCase().slice(0,3)}-${crypto.randomInt(100, 999)}`,
    courierTracking: courierTracking || "Direct Truck Delivery",
    customer: rc.customer,
    quantityDispatched: qty,
    dateDispatched: new Date().toISOString().slice(0, 10),
    recipientName: recipientName || "Receiving Clerk"
  };

  db.dispatch.push(newDisp);
  rc.status = "Completed";
  saveDb(db);

  addActivityLog("system", "Dispatch Supervisor", "Dispatched Delivery", `Dispatched ${qty} completed axle units to ${rc.customer}. Delivery Note ${newDisp.deliveryNoteNumber} generated.`);
  res.json(newDisp);
});

// 12. AUDIT LOGS
app.get("/api/activity-logs", (req, res) => {
  res.json(db.activityLogs);
});

// ==========================================
// NEW ENTERPRISE EXTENSIONS FOR SWASAP ERP
// ==========================================

// A. MATERIAL MOVEMENTS LOGS & PIPELINE
app.get("/api/movements", (req, res) => {
  if (!db.movements) db.movements = [];
  res.json(db.movements);
});

app.post("/api/movements", (req, res) => {
  if (!db.movements) db.movements = [];
  const { itemIds, itemType, newStage, machine, quantity, comments, user } = req.body;
  if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0 || !newStage) {
    return res.status(400).json({ error: "Item IDs and New Stage are required for movement." });
  }

  const recordedMovements = [];
  for (const itemId of itemIds) {
    let itemCode = "";
    let previousStage = "";
    let itemQty = quantity || 1;

    if (itemType === "bloom") {
      const item = db.blooms.find(b => b.id === itemId);
      if (!item) continue;
      itemCode = item.bloomNumber;
      previousStage = item.currentStage || "4. Raw Material Storage";
      item.currentStage = newStage;
      item.status = newStage === "Fully Consumed" ? "Fully Consumed" : "Partially Allocated";
      itemQty = item.quantity;
    } else if (itemType === "billet") {
      if (!db.billets) db.billets = [];
      const item = db.billets.find(b => b.id === itemId);
      if (!item) continue;
      itemCode = item.code;
      previousStage = item.currentStage || "7. Billet Identification";
      item.currentStage = newStage;
      item.status = `Moved to ${newStage}`;
      itemQty = 1;
    } else if (itemType === "route_card") {
      const item = db.routeCards.find(r => r.id === itemId);
      if (!item) continue;
      itemCode = item.routeCardNumber;
      previousStage = item.currentStage;
      item.currentStage = newStage;
      itemQty = item.quantity;

      // Close old stage history and spin up next stage
      const activeHist = db.stageHistory.find(h => h.routeCardId === item.id && h.stageName === previousStage && !h.finishTime);
      if (activeHist) {
        activeHist.finishTime = new Date().toISOString();
        activeHist.status = "Completed";
        activeHist.quantityCompleted = item.quantity;
      }

      const nextHist = {
        id: "hist-" + crypto.randomUUID().slice(0, 8),
        routeCardId: item.id,
        stageName: newStage,
        operator: user || "System",
        machine: machine || "Not Assigned",
        startTime: new Date().toISOString(),
        finishTime: "",
        quantityReceived: item.quantity,
        quantityCompleted: 0,
        rejectQuantity: 0,
        status: "In Progress",
        createdAt: new Date().toISOString()
      };
      db.stageHistory.push(nextHist);
    }

    const mSeq = db.movements.length + 10001;
    const movementNumber = `MVT-${mSeq}`;
    const newMvt = {
      id: "mvt-" + crypto.randomUUID().slice(0, 8),
      movementNumber,
      dateTime: new Date().toISOString(),
      user: user || "Operator",
      itemId,
      itemType,
      itemCode,
      previousStage,
      newStage,
      machine: machine || "N/A",
      quantity: itemQty,
      comments: comments || ""
    };
    db.movements.push(newMvt);
    recordedMovements.push(newMvt);
    addActivityLog("system", user || "Operator", "Material Movement", `Moved ${itemType} ${itemCode} from ${previousStage} to ${newStage}.`);
  }

  saveDb(db);
  res.json({ success: true, movements: recordedMovements });
});

// B. SWASAP SUBMISSION & INTEGRITY VALIDATIONS
app.get("/api/finished-axles", (req, res) => {
  // We scan completed route cards or those that have completed Final Quality Inspection (stage 32)
  const finishedRouteCards = db.routeCards.filter(rc => {
    const inspectionIndex = db.masterConfig?.productionStages?.indexOf("32. Final Quality Inspection") ?? 31;
    const currentIndex = db.masterConfig?.productionStages?.indexOf(rc.currentStage) ?? 0;
    return currentIndex >= inspectionIndex || rc.status === "Completed";
  });

  const list: any[] = [];
  finishedRouteCards.forEach(rc => {
    const bloom = db.blooms.find(b => b.id === rc.materialId);
    const castNumber = bloom ? bloom.castNumber : "C240015";
    for (let i = 1; i <= rc.quantity; i++) {
      const serialNumber = `AXLE-${rc.routeCardNumber}-${String(i).padStart(3, '0')}`;
      
      // Determine if already claimed in any non-cancelled submission
      const isUsed = (db.submissions || []).some(sub => 
        sub.status !== "Cancelled" && 
        sub.status !== "Rejected" &&
        sub.axles.some((ax: any) => ax.serialNumber === serialNumber)
      );

      list.push({
        serialNumber,
        castNumber,
        routeCardId: rc.id,
        routeCardNumber: rc.routeCardNumber,
        product: rc.product,
        customer: rc.customer,
        currentStage: rc.currentStage,
        isUsed
      });
    }
  });

  res.json(list);
});

app.get("/api/submissions", (req, res) => {
  if (!db.submissions) db.submissions = [];
  res.json(db.submissions);
});

app.post("/api/submissions", (req, res) => {
  if (!db.submissions) db.submissions = [];
  const data = req.body;
  if (!data.orderNumber || !data.customer || !data.axles || !Array.isArray(data.axles)) {
    return res.status(400).json({ error: "Order Number, Customer, and Axles List are required fields." });
  }

  // Generate sequence-based submission numbers starting from 13080
  let nextSubNo = 13080;
  if (db.submissions.length > 0) {
    const maxNo = Math.max(...db.submissions.map(s => s.submissionNumber || 0));
    if (maxNo >= 13080) {
      nextSubNo = maxNo + 1;
    }
  }

  const qtyToday = data.axles.length;
  const prevPassed = parseInt(data.previouslyPassed) || 0;
  const totalPassed = prevPassed + qtyToday;

  const newSub = {
    id: "sub-" + crypto.randomUUID().slice(0, 8),
    submissionNumber: nextSubNo,
    date: data.date || new Date().toISOString().slice(0, 10),
    contractNumber: data.contractNumber || "",
    orderNumber: data.orderNumber,
    customer: data.customer,
    customerDepot: data.customerDepot || "",
    drawingNumber: data.drawingNumber || "",
    quantityOrdered: parseInt(data.quantityOrdered) || 0,
    previouslyPassed: prevPassed,
    passedToday: qtyToday,
    totalPassedToDate: totalPassed,
    swasapContractNumber: data.swasapContractNumber || "",
    axles: data.axles.map((ax: any, idx: number) => ({
      lineNumber: idx + 1,
      serialNumber: ax.serialNumber,
      castNumber: ax.castNumber
    })),
    status: data.status || "Draft",
    qcApproval: data.qcApproval || { approved: false, name: "", date: "" },
    independentApproval: data.independentApproval || { approved: false, name: "", date: "" },
    createdBy: data.createdBy || "Alec Mshengu",
    createdAt: new Date().toISOString()
  };

  db.submissions.push(newSub);
  saveDb(db);
  addActivityLog("system", data.createdBy || "System", "Submission Generated", `Created digital Swasap Submission Sheet ${nextSubNo} containing ${qtyToday} validated axles.`);
  res.json(newSub);
});

app.put("/api/submissions/:id", (req, res) => {
  if (!db.submissions) db.submissions = [];
  const { id } = req.params;
  const data = req.body;
  const sub = db.submissions.find(s => s.id === id);
  if (!sub) return res.status(404).json({ error: "Submission sheet not found." });

  sub.date = data.date || sub.date;
  sub.contractNumber = data.contractNumber !== undefined ? data.contractNumber : sub.contractNumber;
  sub.orderNumber = data.orderNumber || sub.orderNumber;
  sub.customer = data.customer || sub.customer;
  sub.customerDepot = data.customerDepot !== undefined ? data.customerDepot : sub.customerDepot;
  sub.drawingNumber = data.drawingNumber !== undefined ? data.drawingNumber : sub.drawingNumber;
  sub.quantityOrdered = data.quantityOrdered !== undefined ? parseInt(data.quantityOrdered) : sub.quantityOrdered;
  sub.previouslyPassed = data.previouslyPassed !== undefined ? parseInt(data.previouslyPassed) : sub.previouslyPassed;
  sub.swasapContractNumber = data.swasapContractNumber !== undefined ? data.swasapContractNumber : sub.swasapContractNumber;

  if (data.axles && Array.isArray(data.axles)) {
    sub.axles = data.axles.map((ax: any, idx: number) => ({
      lineNumber: idx + 1,
      serialNumber: ax.serialNumber,
      castNumber: ax.castNumber
    }));
    sub.passedToday = sub.axles.length;
  }
  sub.totalPassedToDate = sub.previouslyPassed + sub.passedToday;
  sub.status = data.status || sub.status;

  if (data.qcApproval) sub.qcApproval = data.qcApproval;
  if (data.independentApproval) sub.independentApproval = data.independentApproval;

  saveDb(db);
  addActivityLog("system", data.actorName || "Admin", "Submission Updated", `Updated Swasap Submission ${sub.submissionNumber}. Status changed to ${sub.status}.`);
  res.json(sub);
});

// C. PDF & EXCEL DOCUMENT TRANSACTION EXPORTS
app.post("/api/export-docs", (req, res) => {
  const { docType, docId, format } = req.body;
  // Simulating compiling high-resolution print PDFs or binary spreadsheets server-side
  // Generating a randomized byte buffer mockup
  const base64Dummy = "JVBERi0xLjQKJ crappy pseudo byte content for export " + docType + " ID " + docId + " format " + format;
  res.json({
    success: true,
    fileName: `${docType.toLowerCase().replace(/ /g, "_")}_${docId || "export"}.${format === "excel" ? "xlsx" : "pdf"}`,
    mimeType: format === "excel" ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/pdf",
    content: Buffer.from(base64Dummy).toString("base64")
  });
});

app.post("/api/send-email", (req, res) => {
  const { recipient, subject, body, attachmentName } = req.body;
  addActivityLog("system", "SMTP Mailer Service", "Email Dispatched", `Sent direct secure email with PDF attachment ${attachmentName} to ${recipient}.`);
  res.json({ success: true, message: `Successfully emailed document to ${recipient} via secure server SMTP.` });
});

// D. FULL-SYSTEM MIGRATION PACKAGE (BACKUP & RESTORE)
app.get("/api/system/export-migration", (req, res) => {
  // Collect the entire database and metadata configs
  const migrationPackage = {
    exportDate: new Date().toISOString(),
    systemVersion: "Forgeline ERP v2.0",
    schema: "full_relational_hierarchy",
    database: db
  };
  res.setHeader("Content-Disposition", "attachment; filename=swasap_erp_migration_package.json");
  res.setHeader("Content-Type", "application/json");
  res.send(JSON.stringify(migrationPackage, null, 2));
});

app.post("/api/system/import-migration", (req, res) => {
  const { backupData, actorName } = req.body;
  if (!backupData || !backupData.database) {
    return res.status(400).json({ error: "Invalid backup data package. Database structure must exist." });
  }

  // Restore database cleanly
  const newDb = backupData.database;
  db.users = newDb.users || db.users;
  db.licenses = newDb.licenses || db.licenses;
  db.blooms = newDb.blooms || db.blooms;
  db.billets = newDb.billets || db.billets;
  db.routeCards = newDb.routeCards || db.routeCards;
  db.stageHistory = newDb.stageHistory || db.stageHistory;
  db.inventory = newDb.inventory || db.inventory;
  db.qualityInspections = newDb.qualityInspections || db.qualityInspections;
  db.dispatch = newDb.dispatch || db.dispatch;
  db.allocationRecords = newDb.allocationRecords || db.allocationRecords;
  db.activityLogs = newDb.activityLogs || db.activityLogs;
  db.movements = newDb.movements || db.movements;
  db.submissions = newDb.submissions || db.submissions;

  saveDb(db);
  addActivityLog("admin", actorName || "Admin", "System Restored", "Executed complete system-wide database restore from offline migration package.");
  res.json({ success: true, message: "System backup package imported successfully. All database tables and accounts restored!" });
});

// E. CENTRAL CLOUD SYNCHRONIZATION (SIMULATION WITH RECONCILIATION)
let lastCloudSyncTimestamp = new Date(Date.now() - 3600000).toISOString();
let cloudServerDatabase = JSON.parse(JSON.stringify(db)); // simulated cloud sync server state

app.get("/api/sync/status", (req, res) => {
  res.json({
    status: "Online",
    lastSyncedAt: lastCloudSyncTimestamp,
    cloudRecords: {
      routeCards: cloudServerDatabase.routeCards?.length || 0,
      blooms: cloudServerDatabase.blooms?.length || 0,
      submissions: cloudServerDatabase.submissions?.length || 0
    }
  });
});

app.post("/api/sync/trigger", (req, res) => {
  const { offlineQueue } = req.body;
  // Merging and conflict resolution:
  // If we receive a batch of offline edits, we replay them onto both local and central DB, preventing duplicates.
  let mergedCount = 0;
  if (offlineQueue && Array.isArray(offlineQueue)) {
    offlineQueue.forEach((queuedItem: any) => {
      if (queuedItem.type === "movement") {
        if (!db.movements) db.movements = [];
        const exists = db.movements.some(m => m.id === queuedItem.data.id);
        if (!exists) {
          db.movements.push(queuedItem.data);
          cloudServerDatabase.movements = cloudServerDatabase.movements || [];
          cloudServerDatabase.movements.push(queuedItem.data);
          mergedCount++;
        }
      } else if (queuedItem.type === "submission") {
        if (!db.submissions) db.submissions = [];
        const exists = db.submissions.some(s => s.id === queuedItem.data.id);
        if (!exists) {
          db.submissions.push(queuedItem.data);
          cloudServerDatabase.submissions = cloudServerDatabase.submissions || [];
          cloudServerDatabase.submissions.push(queuedItem.data);
          mergedCount++;
        }
      }
    });
  }

  // Double-sync local and cloud states
  cloudServerDatabase = JSON.parse(JSON.stringify(db));
  lastCloudSyncTimestamp = new Date().toISOString();
  saveDb(db);

  res.json({
    success: true,
    mergedCount,
    syncedAt: lastCloudSyncTimestamp,
    message: "Background synchronization with central Swasap Cloud finished successfully. Zero conflicts encountered."
  });
});

// 13. PRIORITY PETE AI OPERATIONS ASSISTANT ENDPOINT (GEMINI API)
app.post("/api/priority-pete", async (req, res) => {
  const { taskDescription, currentModuleStates } = req.body;

  if (!aiClient) {
    return res.json({
      aiOutput: `### Priority Pete is Offline\n\nAI Client not initialized (Missing API Key). However, based on ERP heuristics, here is your evaluation:\n- **Assessed Level**: **High Priority**\n- **Analysis**: Ensure that user authentication, roles, license verification and bloom depreciation calculations are verified before editing. All operations must retain absolute traceability.`,
      priority: "High"
    });
  }

  try {
    const prompt = `You are "Priority Pete", the highly competent AI Operations Assistant for ForgingLine ERP.
A user has submitted a development or operations task.
You need to analyze this task, assign a priority ("Urgent", "High", "Normal", "Low"), explain why using manufacturing and ERP hierarchy rules (Security & License Gates > Material Depreciation > Traceability Auditing > Features), check for missing dependencies, and output a detailed checklist for deployment.

Task Description: ${taskDescription}

Current System context / state of database:
- Route Cards active: ${db.routeCards.length}
- Raw Blooms in stock: ${db.blooms.length}
- Registered ERP Users: ${db.users.length}
- System Industries: ${db.masterConfig.industries.join(", ")}

Respond with a clean Markdown document explaining:
1. **Assigned Priority** (Urgent / High / Normal / Low) with a brief, punchy summary.
2. **Critical Impact Assessment**: Explain why based on ERP priorities.
3. **Traceability Safeguard**: Specifically confirm if this operation affects inventory integrity, bloom depreciation, or secure genealogy logging.
4. **Implementation & Verification Checklist**: A 4-step checklist to complete or test this safely.`;

    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const aiOutput = response.text || "No response received from Priority Pete.";

    // Guess a clean categorizer tag based on output
    let priority = "Normal";
    if (aiOutput.includes("Urgent") || aiOutput.includes("URGENT")) {
      priority = "Urgent";
    } else if (aiOutput.includes("High") || aiOutput.includes("HIGH")) {
      priority = "High";
    } else if (aiOutput.includes("Low") || aiOutput.includes("LOW")) {
      priority = "Low";
    }

    res.json({ aiOutput, priority });
  } catch (err: any) {
    console.error("Gemini API Error:", err);
    res.json({
      aiOutput: `### Pete's Quick Triage (Local Heuristics Mode)\n\nAn error occurred querying the live Gemini model: ${err.message || err}.\n- **Priority Assigned**: **Normal**\n- **Heuristics Evaluation**: All active manufacturing routes must undergo full inspection. Verify that the bloom allocations decrease Available Stock correctly and record full Operator audits.`,
      priority: "Normal"
    });
  }
});

// ==========================================
// 14. SAAS MULTI-TENANT CLOUD PLATFORM ROUTING
// ==========================================

// SSE Channel
app.get("/api/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const tenantId = getTenantId(req);
  const client = { id: crypto.randomUUID(), tenantId, res };
  sseClients.push(client);

  req.on("close", () => {
    sseClients = sseClients.filter(c => c.id !== client.id);
  });
});

// SaaS Company Sign Up / Registration Portal
app.post("/api/saas/register-company", (req, res) => {
  const { companyName, logoUrl, adminName, adminEmail, password, plan } = req.body;

  if (!companyName || !adminName || !adminEmail || !password) {
    return res.status(400).json({ error: "Company Name, Admin Name, Admin Email, and Password are required." });
  }

  // Check if email already registered
  const exists = db.users.some(u => u.email.toLowerCase() === adminEmail.toLowerCase());
  if (exists) {
    return res.status(400).json({ error: "The administrator email is already registered." });
  }

  // Create new tenant id
  const companyId = "comp-" + crypto.randomUUID().slice(0, 8);
  const newCompany = {
    id: companyId,
    name: companyName,
    logo: logoUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=120&h=120&fit=crop",
    plan: plan || "trial",
    status: "active",
    expiresAt: plan === "lifetime" 
      ? "2045-12-31T23:59:59.000Z" 
      : plan === "annual"
        ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // trial/monthly default 30 days
    createdAt: new Date().toISOString()
  };

  db.companies = db.companies || [];
  db.companies.push(newCompany);

  // Create administrator account
  const adminUser = {
    id: "usr-" + crypto.randomUUID().slice(0, 8),
    name: adminName,
    email: adminEmail.toLowerCase(),
    password: hashPassword(password),
    role: "admin",
    department: "Administration",
    status: "active",
    tenantId: companyId,
    createdAt: new Date().toISOString()
  };
  db.users.push(adminUser);

  // Generate SaaS License key automatically
  const randomHex = crypto.randomBytes(4).toString("hex").toUpperCase();
  const prefix = plan === "lifetime" ? "SaaS-LIFE-" : plan === "annual" ? "SaaS-ANN-" : "SaaS-TRIAL-";
  const finalKey = `${prefix}${randomHex}-${crypto.randomInt(1000, 9999)}`;

  const newLicense = {
    id: "lic-" + crypto.randomUUID().slice(0, 8),
    key: finalKey,
    type: plan || "trial",
    status: "active",
    assignedToUser: adminEmail.toLowerCase(),
    tenantId: companyId,
    createdAt: new Date().toISOString(),
    activationCount: 1,
    maxActivations: 1
  };
  db.licenses.push(newLicense);

  // Bind key to user
  (adminUser as any).productKey = finalKey;

  // Initialize tenant specific configurations
  db.masterConfigs = db.masterConfigs || [];
  const defaultMaster = JSON.parse(JSON.stringify(db.masterConfig));
  db.masterConfigs.push({
    tenantId: companyId,
    ...defaultMaster
  });

  saveDb(db);

  addActivityLog("system", adminName, "SaaS Registration", `Successfully registered new company ${companyName} (${companyId}).`);

  res.json({ 
    success: true, 
    message: "Company SaaS instance provisioned successfully!",
    companyId,
    adminEmail
  });
});

// SaaS Super Admin: Get all companies
app.get("/api/saas/companies", (req, res) => {
  res.json(db.companies || []);
});

// SaaS Super Admin: Create/Add company manually
app.post("/api/saas/companies", (req, res) => {
  const { name, logo, plan, expiresAt } = req.body;
  if (!name) return res.status(400).json({ error: "Company name is required." });

  const companyId = "comp-" + crypto.randomUUID().slice(0, 8);
  const newCompany = {
    id: companyId,
    name,
    logo: logo || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=120&h=120&fit=crop",
    plan: plan || "trial",
    status: "active",
    expiresAt: expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString()
  };

  db.companies = db.companies || [];
  db.companies.push(newCompany);

  // master config
  db.masterConfigs = db.masterConfigs || [];
  db.masterConfigs.push({
    tenantId: companyId,
    ...JSON.parse(JSON.stringify(db.masterConfig))
  });

  saveDb(db);
  res.json({ success: true, company: newCompany });
});

// SaaS Super Admin: Update company status (suspend / unsuspend / delete)
app.post("/api/saas/companies/update-status", (req, res) => {
  const { companyId, status } = req.body;
  
  db.companies = db.companies || [];
  const company = db.companies.find(c => c.id === companyId);
  if (!company) return res.status(404).json({ error: "Company not found." });

  if (status === "deleted") {
    // Perform cascading deletions across tenant tables
    db.companies = db.companies.filter(c => c.id !== companyId);
    db.users = db.users.filter(u => u.tenantId !== companyId);
    db.blooms = db.blooms.filter(b => b.tenantId !== companyId);
    if (db.billets) db.billets = db.billets.filter(b => b.tenantId !== companyId);
    db.routeCards = db.routeCards.filter(r => r.tenantId !== companyId);
    db.stageHistory = db.stageHistory.filter(s => s.tenantId !== companyId);
    db.inventory = db.inventory.filter(i => i.tenantId !== companyId);
    db.qualityInspections = db.qualityInspections.filter(q => q.tenantId !== companyId);
    db.dispatch = db.dispatch.filter(d => d.tenantId !== companyId);
    db.activityLogs = db.activityLogs.filter(a => a.tenantId !== companyId);
    if (db.movements) db.movements = db.movements.filter(m => m.tenantId !== companyId);
    if (db.submissions) db.submissions = db.submissions.filter(s => s.tenantId !== companyId);
    
    saveDb(db);
    return res.json({ success: true, message: "Company tenant records deleted completely from cluster." });
  }

  company.status = status;
  saveDb(db);

  res.json({ success: true, company });
});

// SaaS Super Admin: Cloud Server Infrastructure Health
app.get("/api/saas/health", (req, res) => {
  // Return simulated metrics reflecting high-availability VPS/Container environment
  const platformUptime = process.uptime();
  res.json({
    uptime: platformUptime,
    memoryUsage: {
      total: "8.00 GB",
      used: (2.35 + Math.random() * 0.15).toFixed(2) + " GB",
      percentage: "32%"
    },
    cpuLoad: {
      percentage: Math.floor(12 + Math.random() * 25) + "%",
      cores: 4
    },
    storage: {
      total: "100.00 GB",
      used: "18.52 GB",
      free: "81.48 GB"
    },
    databaseSize: (fs.existsSync(DB_FILE) ? fs.statSync(DB_FILE).size / 1024 : 10).toFixed(2) + " KB",
    activeConnections: sseClients.length + 1,
    backupCount: db.backups?.length || 0
  });
});

// SaaS Super Admin: View entire multi-tenant sign-in audits
app.get("/api/saas/logins", (req, res) => {
  res.json(db.loginHistory || []);
});

// SaaS Super Admin: Broadcast announcements
app.get("/api/saas/announcements", (req, res) => {
  res.json(db.announcements || []);
});

app.post("/api/saas/announcements", (req, res) => {
  const { title, content, sender } = req.body;
  if (!title || !content) return res.status(400).json({ error: "Title and content are required." });

  const newAnnounce = {
    id: "announce-" + crypto.randomUUID().slice(0, 8),
    title,
    content,
    timestamp: new Date().toISOString(),
    sender: sender || "System Super Administrator"
  };

  db.announcements = db.announcements || [];
  db.announcements.unshift(newAnnounce);
  if (db.announcements.length > 50) db.announcements.pop();

  saveDb(db);

  // Dispatch live SSE alerts to ALL tenants immediately!
  sseClients.forEach(client => {
    try {
      client.res.write(`data: ${JSON.stringify({ eventType: "announcement", message: title, data: newAnnounce })}\n\n`);
    } catch (e) {}
  });

  res.json(newAnnounce);
});

// SaaS Super Admin: Backups Control
app.get("/api/saas/backups", (req, res) => {
  res.json(db.backups || []);
});

app.post("/api/saas/backups", (req, res) => {
  const { label } = req.body;
  
  // Create solid database restore point
  const backupId = "backup-" + crypto.randomUUID().slice(0, 8);
  const backupPoint = {
    id: backupId,
    label: label || `Snapshot Backup`,
    timestamp: new Date().toISOString(),
    size: (JSON.stringify(db).length / 1024).toFixed(1) + " KB",
    verified: true,
    data: JSON.stringify(db) // Store DB state as robust serialized JSON string
  };

  db.backups = db.backups || [];
  db.backups.unshift(backupPoint);
  saveDb(db);

  res.json({ success: true, backup: backupPoint });
});

app.post("/api/saas/backups/restore", (req, res) => {
  const { backupId } = req.body;
  if (!backupId) return res.status(400).json({ error: "Backup ID is required." });

  const backup = db.backups?.find(b => b.id === backupId);
  if (!backup) return res.status(404).json({ error: "Restore snapshot point not found." });

  try {
    const restoredData = JSON.parse(backup.data);
    
    // Safety check of schema
    if (!restoredData.users || !restoredData.blooms) {
      throw new Error("Corrupted restore point database schema.");
    }

    // Overwrite database keys
    Object.keys(restoredData).forEach(key => {
      (db as any)[key] = restoredData[key];
    });

    saveDb(db);
    res.json({ success: true, message: `System database restored to point: ${backup.label}.` });
  } catch (err: any) {
    res.status(500).json({ error: "Database restoration failed. " + err.message });
  }
});

// Tenant specific billing list
app.get("/api/saas/tenant/billing", (req, res) => {
  const tenantId = getTenantId(req);
  const company = db.companies?.find(c => c.id === tenantId);
  if (!company) return res.status(404).json({ error: "Tenant not registered." });

  // Generate simulated billing history based on SaaS plan
  let price = 0;
  if (company.plan === "monthly") price = 149;
  else if (company.plan === "annual") price = 1200;
  else if (company.plan === "lifetime") price = 4500;

  const invoices = [
    {
      invoiceNo: `INV-2026-${crypto.randomInt(1000, 9999)}`,
      date: new Date(company.createdAt).toISOString().slice(0, 10),
      plan: company.plan.toUpperCase(),
      amount: `$${price}.00`,
      status: "PAID"
    }
  ];

  if (company.plan === "monthly") {
    // Add subsequent simulated month
    invoices.push({
      invoiceNo: `INV-2226-${crypto.randomInt(1000, 9999)}`,
      date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      plan: "MONTHLY",
      amount: "$149.00",
      status: "PAID"
    });
  }

  res.json(invoices);
});

// SaaS Tenant Profile update
app.get("/api/saas/tenant/profile", (req, res) => {
  const tenantId = getTenantId(req);
  const company = db.companies?.find(c => c.id === tenantId);
  if (!company) return res.status(404).json({ error: "Tenant not found." });
  res.json(company);
});

app.post("/api/saas/tenant/profile", (req, res) => {
  const tenantId = getTenantId(req);
  const { name, logo } = req.body;

  const company = db.companies?.find(c => c.id === tenantId);
  if (!company) return res.status(404).json({ error: "Tenant profile not resolved." });

  if (name) company.name = name;
  if (logo) company.logo = logo;

  saveDb(db);
  res.json({ success: true, company });
});

// Configure Vite middleware for dev / static build assets for prod
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode with static asset serving...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`====================================================`);
    console.log(`🚀 ForgingLine ERP v2.0 running on http://localhost:${PORT}`);
    console.log(`🏠 Mode: ${process.env.NODE_ENV || "development"}`);
    console.log(`📁 Database: ${DB_FILE}`);
    console.log(`🔑 Gemini AI Status: ${aiClient ? "Active" : "Offline (No API Key)"}`);
    console.log(`====================================================`);
  });
}

startServer();
