const express = require("express");
const Joi = require("joi");
const VaultItem = require("../models/VaultItem");
const protect = require("../middlewares/auth");
const { encryptText, decryptText } = require("../utils/crypto");
const { recordAudit } = require("../utils/logger");

const router = express.Router();

const vaultItemSchema = Joi.object({
  title: Joi.string().trim().required(),
  username: Joi.string().trim().required(),
  password: Joi.string().required(),
});

// Get all saved vault titles (without decrypting passwords yet)
router.get("/", protect, async (req, res) => {
  try {
    const items = await VaultItem.find({ userId: req.user.id }).select(
      "title username createdAt",
    );
    return res.json(items);
  } catch (err) {
    console.error("Fetch vault items error:", err.message);
    return res.status(500).json({ message: "Failed to fetch vault items" });
  }
});

// Save Encrypted Password
router.post("/", protect, async (req, res) => {
  const { error, value } = vaultItemSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { encryptedData, iv, authTag } = encryptText(value.password);
    const item = await VaultItem.create({
      userId: req.user.id,
      title: value.title,
      username: value.username,
      encryptedPassword: encryptedData,
      iv,
      authTag,
    });

    await recordAudit(
      req.user.id,
      "CREATE_PASSWORD",
      `Saved password for ${value.title}`,
      req.ip,
    );
    return res.status(201).json({ id: item._id, title: item.title });
  } catch (err) {
    console.error("Save vault item error:", err.message);
    return res.status(500).json({ message: "Encryption error" });
  }
});

// Get & Decrypt Single Password (Strict IDOR Ownership Check)
router.get("/:id", protect, async (req, res) => {
  try {
    const item = await VaultItem.findById(req.params.id);
    if (!item || item.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    const decryptedPassword = decryptText(
      item.encryptedPassword,
      item.iv,
      item.authTag,
    );
    await recordAudit(
      req.user.id,
      "VIEW_PASSWORD",
      `Viewed password for ${item.title}`,
      req.ip,
    );
    return res.json({
      title: item.title,
      username: item.username,
      password: decryptedPassword,
    });
  } catch (err) {
    console.error("Decrypt vault item error:", err.message);
    return res.status(500).json({ message: "Decryption error" });
  }
});

module.exports = router;
