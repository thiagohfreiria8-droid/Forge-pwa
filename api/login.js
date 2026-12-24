const verifyPassword = require("../verify.password");

module.exports = (req, res) => {
if (req.method !== "POST") {
return res.status(405).json({ error: "Método não permitido" });
}

const { password } = req.body;
const isValid = verifyPassword(JSON.stringify({ password }));

if (isValid) {
return res.status(200).json({ status: "ok", message: "Acesso liberado" });
} else {
return res.status(401).json({ status: "erro", message: "Senha inválida" });
}
};
