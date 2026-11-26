const crypto = require("node:crypto");

const ALGORITHM = "aes-256-gcm";

const getEncryptionKey = () => {
  const keyHex = process.env.ENCRYPTION_KEY;
  if (keyHex?.length !== 64) {
    throw new Error(
      "ENCRYPTION_KEY must be a valid 64-character hex string (32 bytes).",
    );
  }
  return Buffer.from(keyHex, "hex");
};

// Encrypt Text (Passwords)
const encryptText = (plainText) => {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(plainText, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");
  return { encryptedData: encrypted, iv: iv.toString("hex"), authTag };
};

// Decrypt Text (Passwords)
const decryptText = (encryptedData, ivHex, authTagHex) => {
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(ivHex, "hex"),
  );
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  let decrypted = decipher.update(encryptedData, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
};

// Encrypt File Buffer (Documents)
const encryptBuffer = (buffer) => {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag().toString("hex");
  return { encryptedBuffer: encrypted, iv: iv.toString("hex"), authTag };
};

// Decrypt File Buffer (Documents)
const decryptBuffer = (encryptedBuffer, ivHex, authTagHex) => {
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(ivHex, "hex"),
  );
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
};

module.exports = { encryptText, decryptText, encryptBuffer, decryptBuffer };
