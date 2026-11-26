const winston = require("winston");
const AuditLog = require("../models/AuditLog");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.File({ filename: "audit.log" })],
});

const recordAudit = async (userId, action, details, ipAddress) => {
  logger.info({ userId, action, details, ipAddress, timestamp: new Date() });
  await AuditLog.create({ userId, action, details, ipAddress });
};

module.exports = { logger, recordAudit };
