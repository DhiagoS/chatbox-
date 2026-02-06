import bcrypt from "bcryptjs";
import { getPool } from "../../../../lib/db.js";
import { signToken } from "../../../../lib/auth.js";

export async function POST(request) {
  try {
    const body = await request.json();
    const { username, password } = body || {};
    if (!username || !password) {
      return new Response(JSON.stringify({ error: "Missing credentials" }), {
        status: 400
      });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1",
      [username]
    );
    const user = rows?.[0];
    if (!user) {
      return new Response(JSON.stringify({ error: "Invalid credentials" }), {
        status: 401
      });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return new Response(JSON.stringify({ error: "Invalid credentials" }), {
        status: 401
      });
    }

    const token = signToken({ id: user.id, username: user.username });
    return new Response(JSON.stringify({ token }), { status: 200 });
  } catch (error) {
    console.error("login error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}
