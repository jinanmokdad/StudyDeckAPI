import express from "express";
import * as z from "zod";
import bcrypt from "bcryptjs";
import validate from "../middleware/validation.js";
import prisma from "../lib/prismaClient.js";
import { createToken } from "../lib/tokens.js";

const router = express.Router();

const loginSchema = z.strictObject({
    email: z.string("Email is required.").trim().toLowerCase()
        .pipe(z.email("Enter a valid email address.")),
    password: z.string("Password is required.").min(1, "Password is required.").max(72)
});

// POST /auth  -> log in and receive a JWT
router.post("/", validate(loginSchema), async (req, res) => {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });

    // Same message for "no such email" and "wrong password",
    // so nobody can find out which emails are registered.
    if (!user) {
        return res.status(401).json({ error: "Invalid email or password." });
    }

    // Compare the typed password with the saved bcrypt hash
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
        return res.status(401).json({ error: "Invalid email or password." });
    }

    res.json({
        token: createToken(user),
        user: { id: user.id, name: user.name, email: user.email }
    });
});

export default router;
