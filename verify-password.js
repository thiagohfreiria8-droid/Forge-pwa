// Código que roda SOMENTE no servidor. A senha vem da variável de ambiente.
const crypto = require("node:crypto");

const hash = (v) => crypto.createHash("sha256").update(v, "utf8").digest();

module.exports = function verifyPassword(body) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false; // sem variável configurada, ninguém entra
  let data = body;
  if (typeof data === "string") {
    try { data = JSON.parse(data); } catch { return false; }
  }
  const given = data && data.password;
  if (typeof given !== "string") return false;
  // comparação em tempo constante
  return crypto.timingSafeEqual(hash(given), hash(expected));
};
