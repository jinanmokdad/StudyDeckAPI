import jwt from "jsonwebtoken";

// Signs a JWT that identifies the user. Only the id, name and email go in it,
// never the password or its hash.
export function createToken(user) {
    return jwt.sign(
        { id: user.id, name: user.name, email: user.email },
        process.env.JWT_SECRET,
        { algorithm: "HS256", expiresIn: process.env.JWT_EXPIRES_IN || "12h" }
    );
}

// Throws if the token is missing, tampered with or expired.
export function verifyToken(token) {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
}
