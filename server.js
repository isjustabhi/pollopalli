const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const multer = require("multer");

loadEnv();

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const ORGANIZER_PASSWORD = process.env.ORGANIZER_PASSWORD || "pollopalli-organizer";
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(ROOT, "uploads");
const DB_FILE = path.join(DATA_DIR, "applications.json");
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
const CATEGORIES = {
  ssc: { label: "10th Class", boards: ["AP SSC / DGE", "Telangana SSC / DGE"] },
  inter1: { label: "Inter 1st Year", boards: ["AP Intermediate", "Telangana Intermediate"] },
  inter2: { label: "Inter 2nd Year", boards: ["AP Intermediate", "Telangana Intermediate"] },
};
const RESULT_TYPES = new Set(["year-only", "combined"]);
const STATUSES = new Set(["pending", "approved", "rejected"]);

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "[]");

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = extensionFor(file);
      cb(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`);
    },
  }),
  limits: { fileSize: MAX_FILE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      cb(new Error("Upload a PDF, JPG, PNG, or WEBP marks memo."));
      return;
    }
    cb(null, true);
  },
});

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(ROOT, "public")));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/applications", (req, res) => {
  upload.single("memo")(req, res, (err) => {
    if (err) {
      const message = err.code === "LIMIT_FILE_SIZE" ? "Marks memo must be 5 MB or smaller." : err.message;
      return res.status(400).json({ error: message });
    }

    try {
      const application = parseApplication(req.body, req.file);
      const records = readApplications();
      records.unshift(application);
      writeApplications(records);
      res.status(201).json({
        id: application.id,
        message: "Your entry will remain pending until reviewed by the organizer.",
      });
    } catch (error) {
      if (req.file) fs.unlink(req.file.path, () => {});
      res.status(400).json({ error: error.message });
    }
  });
});

app.post("/api/organizer/login", (req, res) => {
  const password = String(req.body.password || "");
  if (!timingSafeEqual(password, ORGANIZER_PASSWORD)) {
    return res.status(401).json({ error: "Incorrect organizer password." });
  }
  const token = signSession({ role: "organizer", exp: Date.now() + 12 * 60 * 60 * 1000 });
  res.setHeader("Set-Cookie", cookieHeader(token));
  res.json({ ok: true });
});

app.post("/api/organizer/logout", (_req, res) => {
  res.setHeader("Set-Cookie", "organizer_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");
  res.json({ ok: true });
});

app.get("/api/organizer/session", (req, res) => {
  res.json({ authenticated: Boolean(readSession(req)) });
});

app.get("/api/organizer/applications", requireOrganizer, (req, res) => {
  const category = String(req.query.category || "");
  const status = String(req.query.status || "");
  let records = readApplications().map(publicRecord);
  if (CATEGORIES[category]) records = records.filter((item) => item.category === category);
  if (STATUSES.has(status)) records = records.filter((item) => item.status === status);
  records.sort((a, b) => b.percentage - a.percentage || b.createdAt.localeCompare(a.createdAt));
  res.json({ applications: records });
});

app.get("/api/organizer/applications/:id/memo", requireOrganizer, (req, res) => {
  const record = readApplications().find((item) => item.id === req.params.id);
  if (!record) return res.status(404).json({ error: "Application not found." });
  const filePath = path.join(UPLOAD_DIR, record.memoFile);
  if (!filePath.startsWith(UPLOAD_DIR) || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: "Marks memo not found." });
  }
  res.setHeader("Content-Type", record.memoType);
  res.setHeader("Content-Disposition", `inline; filename="${record.memoOriginalName.replace(/"/g, "")}"`);
  fs.createReadStream(filePath).pipe(res);
});

app.patch("/api/organizer/applications/:id", requireOrganizer, (req, res) => {
  const status = String(req.body.status || "");
  if (!STATUSES.has(status)) return res.status(400).json({ error: "Choose pending, approved, or rejected." });
  const records = readApplications();
  const record = records.find((item) => item.id === req.params.id);
  if (!record) return res.status(404).json({ error: "Application not found." });
  record.status = status;
  record.reviewedAt = new Date().toISOString();
  writeApplications(records);
  res.json({ application: publicRecord(record) });
});

app.get("/organizer", (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "organizer.html"));
});

app.use((err, _req, res, _next) => {
  res.status(500).json({ error: err.message || "Something went wrong." });
});

app.listen(PORT, HOST, () => {
  console.log(`Pollopalli Student Merit Gift running at http://${HOST}:${PORT}`);
});

function parseApplication(body, file) {
  if (!file) throw new Error("Upload a clear copy of the official marks memo.");

  const category = String(body.category || "");
  const fullName = clean(body.fullName, 120);
  const village = clean(body.village, 80);
  const schoolName = clean(body.schoolName, 160);
  const examYear = String(body.examYear || "").trim();
  const board = String(body.board || "").trim();
  const resultType = String(body.resultType || "");
  const marksObtained = Number(body.marksObtained);
  const maximumPossible = Number(body.maximumPossible);

  if (!CATEGORIES[category]) throw new Error("Select an exam category.");
  if (!fullName) throw new Error("Enter the full name as shown on the marks memo.");
  if (!village) throw new Error("Enter the village or hamlet within Pollopalli Panchayat.");
  if (!schoolName) throw new Error("Enter the school or college name.");
  if (!/^\d{4}$/.test(examYear)) throw new Error("Enter a valid exam year.");
  if (!CATEGORIES[category].boards.includes(board)) throw new Error("Select the education board for this exam.");
  if (!RESULT_TYPES.has(resultType)) throw new Error("Select the result type.");
  if (!Number.isFinite(marksObtained) || marksObtained < 0) throw new Error("Enter the marks obtained.");
  if (!Number.isFinite(maximumPossible) || maximumPossible <= 0) throw new Error("Enter the maximum possible marks.");
  if (marksObtained > maximumPossible) throw new Error("Marks obtained cannot be higher than the maximum possible.");
  if (body.reside !== "yes" || body.accuracy !== "yes" || body.consent !== "yes") {
    throw new Error("Confirm residence, accuracy, and consent before submitting.");
  }

  const percentage = Math.round((marksObtained / maximumPossible) * 10000) / 100;
  return {
    id: crypto.randomUUID(),
    category,
    fullName,
    village,
    schoolName,
    examYear,
    board,
    resultType,
    marksObtained,
    maximumPossible,
    percentage,
    memoFile: file.filename,
    memoOriginalName: path.basename(file.originalname || "marks-memo"),
    memoType: file.mimetype,
    status: "pending",
    createdAt: new Date().toISOString(),
    reviewedAt: null,
  };
}

function publicRecord(record) {
  return {
    id: record.id,
    category: record.category,
    categoryLabel: CATEGORIES[record.category].label,
    fullName: record.fullName,
    village: record.village,
    schoolName: record.schoolName,
    examYear: record.examYear,
    board: record.board,
    resultType: record.resultType,
    marksObtained: record.marksObtained,
    maximumPossible: record.maximumPossible,
    percentage: record.percentage,
    memoOriginalName: record.memoOriginalName,
    status: record.status,
    createdAt: record.createdAt,
    reviewedAt: record.reviewedAt,
  };
}

function requireOrganizer(req, res, next) {
  if (!readSession(req)) return res.status(401).json({ error: "Organizer login required." });
  next();
}

function readApplications() {
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeApplications(records) {
  fs.writeFileSync(DB_FILE, JSON.stringify(records, null, 2));
}

function clean(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function extensionFor(file) {
  if (file.mimetype === "application/pdf") return ".pdf";
  if (file.mimetype === "image/png") return ".png";
  if (file.mimetype === "image/webp") return ".webp";
  return ".jpg";
}

function signSession(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function readSession(req) {
  const cookie = parseCookies(req.headers.cookie || "").organizer_session;
  if (!cookie || !cookie.includes(".")) return null;
  const [body, sig] = cookie.split(".");
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  if (!timingSafeEqual(sig, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (payload.role !== "organizer" || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function cookieHeader(token) {
  return `organizer_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200`;
}

function parseCookies(header) {
  return Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf("=");
        return [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
      })
  );
}

function timingSafeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function loadEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  }
}
