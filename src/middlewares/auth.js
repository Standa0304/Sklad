
import jwt from "jsonwebtoken";
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

export function requireAuth(req, res, next) {
  const hdr = req.headers.authorization || "";
  const [, token] = hdr.split(" ");
  if (!token) return res.status(401).json({ message: "Missing Authorization Bearer token" });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload; // { role, perms, ... }
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export function requirePerm(permKey) {
  return (req, res, next) => {
    if (!req.user?.perms?.[permKey]) {
      return res.status(403).json({ message: `Nedostatečná oprávnění: ${permKey}` });
    }
    next();
  };
}
