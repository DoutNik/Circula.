const crypto = require("crypto");

const WEBHOOK_TOLERANCE_SECONDS = 5 * 60;

const verifyMercadoPagoSignature = ({ headers = {}, query = {}, secret, now = Date.now() }) => {
  if (!secret) return false;

  const xSignature = headers["x-signature"];
  const xRequestId = headers["x-request-id"];
  const dataId = query["data.id"];
  if ([xSignature, xRequestId, dataId].some(value => typeof value !== "string" || !value)) return false;

  const fields = Object.fromEntries(
    xSignature.split(",").map((part) => {
      const [key, value] = part.split("=");
      return [key?.trim(), value?.trim()];
    }),
  );
  const timestamp = Number(fields.ts);
  const timestampSeconds = /^\d{13}$/.test(fields.ts) ? timestamp / 1000 : timestamp;
  const signature = fields.v1;
  const nowInSeconds = Math.floor(now / 1000);

  if (
    !/^[a-f0-9]{64}$/.test(signature || "") ||
    !/^\d{10}(\d{3})?$/.test(fields.ts || "") ||
    !Number.isFinite(timestamp) ||
    Math.abs(nowInSeconds - timestampSeconds) > WEBHOOK_TOLERANCE_SECONDS
  ) {
    return false;
  }

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${fields.ts};`;
  const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");

  return expected.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
};

module.exports = { verifyMercadoPagoSignature };
