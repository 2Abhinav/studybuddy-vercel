// Vercel Serverless Function: Authenticated Account Sync Status (/api/study/state handles persistence)
const { getDbInfo } = require("../server/database");
const { requireStudentSession, setSecurityHeaders } = require("../server/security");

module.exports = async (req, res) => {
  setSecurityHeaders(res);
  if (!["GET", "POST"].includes(req.method || "")) {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const auth = await requireStudentSession(req, res, req.method === "POST");
  if (!auth) return;

  return res.status(200).json({
    cloud: true,
    mode: getDbInfo().mode,
    ok: true,
    userId: auth.user.id,
    message: "Workspace syncs automatically to your encrypted Astrivo account.",
  });
};
