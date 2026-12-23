// Netlify: POST /api/admin-login (redirecionado pelo netlify.toml)
const verifyPassword = require("../../lib/verify-password");

exports.handler = async (event) => {
  const body = event.isBase64Encoded
    ? Buffer.from(event.body || "", "base64").toString("utf8")
    : event.body;
  const ok = event.httpMethod === "POST" && verifyPassword(body);
  return {
    statusCode: ok ? 200 : 401,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    body: JSON.stringify({ ok }),
  };
};
