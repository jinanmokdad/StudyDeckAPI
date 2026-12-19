import prisma from "../lib/prismaClient.js";
import { verifyToken } from "../lib/tokens.js";

// requireAuth runs before every protected route.
// 1. Read "Authorization: Bearer <token>"
// 2. Verify the token's signature and expiry with JWT_SECRET
// 3. Load the user from the database and attach it as req.user
const requireAuth = async (req, res, next) => {
    const header = req.get("Authorization") || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ error: "A bearer token is required." });
    }

    let payload;
    try {
        payload = verifyToken(token);
    } catch {
        return res.status(401).json({ error: "Invalid or expired token. Please log in again." });
    }

    // The account may have been deleted after the token was issued
    const user = await prisma.user.findUnique({
        where: { id: payload.id },
        select: { id: true, name: true, email: true }
    });

    if (!user) {
        return res.status(401).json({ error: "User not found. Please log in again." });
    }

    req.user = user;
    next();
};

export default requireAuth;
