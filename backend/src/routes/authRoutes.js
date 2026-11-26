const express = require("express");
const argon2 = require("argon2");
const jwt = require("jsonwebtoken");
const Joi = require("joi");
const User = require("../models/User");
const { recordAudit } = require("../utils/logger");

const router = express.Router();

const authSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
});

// Register
router.post("/register", async (req, res) => {
  const { error, value } = authSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const existingUser = await User.findOne({ email: value.email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const passwordHash = await argon2.hash(value.password, {
      type: argon2.argon2id,
    });
    const user = await User.create({ email: value.email, passwordHash });

    await recordAudit(
      user._id,
      "USER_REGISTER",
      "New account registered",
      req.ip,
    );
    return res.status(201).json({ message: "User registered securely" });
  } catch (err) {
    console.error("Registration error:", err.message);
    return res.status(500).json({ message: "Server error" });
  }
});

// Login
router.post("/login", async (req, res) => {
  const { error, value } = authSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const user = await User.findOne({ email: value.email });
    const isPasswordValid = user
      ? await argon2.verify(user.passwordHash, value.password)
      : false;

    if (!user || !isPasswordValid) {
      await recordAudit(
        null,
        "FAILED_LOGIN",
        `Failed login for ${value.email}`,
        req.ip,
      );
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "15m",
    });
    await recordAudit(user._id, "USER_LOGIN", "User logged in", req.ip);
    return res.json({ token });
  } catch (err) {
    console.error("Login error:", err.message);
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
