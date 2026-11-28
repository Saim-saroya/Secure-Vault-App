require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const cors = require("cors");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const vaultRoutes = require("./routes/vaultRoutes");
const docRoutes = require("./routes/docRoutes");

const app = express();

// Load allowed origins from environment variables (Fixes SonarQube javascript:S5332 clear-text HTTP rule)
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || "https://localhost:3000")
    .split(",")
    .map((origin) => origin.trim()),
);

// 1. Hide Express fingerprint (Fixes OWASP ZAP: Server Leaks Information via "X-Powered-By")
app.disable("x-powered-by");

// 2. Strict HTTP Security Headers (Fixes CSP, Anti-Clickjacking & X-Content-Type-Options)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"], // Removed 'unsafe-inline' for strict SonarQube compliance
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'", ...allowedOrigins],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    frameguard: { action: "deny" }, // Sets X-Frame-Options: DENY
    noSniff: true, // Sets X-Content-Type-Options: nosniff
  }),
);

// 3. Strict CORS Whitelist (Fixes OWASP ZAP: Cross-Domain Misconfiguration)
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
      } else {
        callback(new Error("CORS policy: Origin not allowed"));
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// 4. Body Parser with strict 10KB payload limit (Mitigates DoS)
app.use(express.json({ limit: "10kb" }));

// 5. Express 5 Compatible NoSQL Injection Sanitizer
app.use((req, res, next) => {
  if (req.body) {
    mongoSanitize.sanitize(req.body);
  }
  if (req.params) {
    mongoSanitize.sanitize(req.params);
  }
  next();
});

// 6. Rate Limiter (Mitigates Brute-Force & DoS Attacks)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
});
app.use("/api", limiter);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/vault", vaultRoutes);
app.use("/api/docs", docRoutes);

// Global Error Handler (Prevents stack trace leakage)
app.use((err, req, res, next) => {
  res.status(400).json({ message: err.message || "An error occurred" });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () =>
      console.log(`Secure Vault Server running on port ${PORT}`),
    );
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

void startServer();
