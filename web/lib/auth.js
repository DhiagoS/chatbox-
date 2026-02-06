import jwt from "jsonwebtoken";

const { JWT_SECRET } = process.env;

export const signToken = (payload) => {
  if (!JWT_SECRET) throw new Error("JWT_SECRET missing");
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
};

export const verifyToken = (token) => {
  if (!JWT_SECRET) throw new Error("JWT_SECRET missing");
  return jwt.verify(token, JWT_SECRET);
};

export const requireAuth = (req) => {
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    return { ok: false, status: 401, error: "Missing token" };
  }
  try {
    const decoded = verifyToken(token);
    return { ok: true, decoded };
  } catch {
    return { ok: false, status: 401, error: "Invalid token" };
  }
};
