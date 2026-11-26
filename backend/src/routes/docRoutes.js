const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const Document = require("../models/Document"); // Agar models folder src/models mein hai to "../models/Document" karein
const protect = require("../middlewares/auth");
const upload = require("../middlewares/upload");
const { encryptBuffer, decryptBuffer } = require("../utils/crypto");
const { recordAudit } = require("../utils/logger");

const router = express.Router();
const UPLOADS_DIR = path.resolve(__dirname, "../uploads");

// Get all uploaded documents metadata
router.get("/", protect, async (req, res) => {
  try {
    const docs = await Document.find({ userId: req.user.id }).select(
      "originalName size createdAt",
    );
    return res.json(docs);
  } catch (err) {
    console.error("Fetch documents error:", err.message);
    return res.status(500).json({ message: "Failed to fetch documents" });
  }
});

// Upload & Encrypt Document
router.post("/upload", protect, upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  try {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });

    const { encryptedBuffer, iv, authTag } = encryptBuffer(req.file.buffer);
    const encryptedFileName = `${crypto.randomUUID()}.enc`;
    const filePath = path.join(UPLOADS_DIR, encryptedFileName);

    await fs.writeFile(filePath, encryptedBuffer);

    const safeOriginalName = path.basename(req.file.originalname);
    const doc = await Document.create({
      userId: req.user.id,
      originalName: safeOriginalName,
      encryptedFileName,
      iv,
      authTag,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });

    await recordAudit(
      req.user.id,
      "UPLOAD_DOC",
      `Uploaded ${safeOriginalName}`,
      req.ip,
    );
    return res.status(201).json({ id: doc._id, name: doc.originalName });
  } catch (err) {
    console.error("Document upload error:", err.message);
    return res.status(500).json({ message: "File encryption failed" });
  }
});

// Download & Decrypt Document (Strict IDOR Ownership Check)
router.get("/:id/download", protect, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc || doc.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    const safeFileName = path.basename(doc.encryptedFileName);
    const filePath = path.resolve(UPLOADS_DIR, safeFileName);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(400).json({ message: "Invalid file path" });
    }

    const encryptedBuffer = await fs.readFile(filePath);
    const decryptedBuffer = decryptBuffer(encryptedBuffer, doc.iv, doc.authTag);

    await recordAudit(
      req.user.id,
      "DOWNLOAD_DOC",
      `Downloaded ${doc.originalName}`,
      req.ip,
    );
    res.setHeader("Content-Type", doc.mimeType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${path.basename(doc.originalName)}"`,
    );
    return res.send(decryptedBuffer);
  } catch (err) {
    console.error("Document download error:", err.message);
    return res.status(500).json({ message: "File decryption failed" });
  }
});

module.exports = router;
