import express from "express";
import * as z from "zod";
import bcrypt from "bcryptjs";
import validate from "../middleware/validation.js";
import requireAuth from "../middleware/auth.js";
import prisma from "../lib/prismaClient.js";

const router = express.Router();

// Only these fields are ever sent back: never passwordHash.
const publicUserFields = { id: true, name: true, email: true, createdAt: true };

const registerSchema = z.strictObject({
    name: z.string("Name is required.").trim()
        .min(2, "Name must be at least 2 characters.")
        .max(60, "Name must be 60 characters or less."),
    email: z.string("Email is required.").trim().toLowerCase()
        .pipe(z.email("Enter a valid email address.")),
    password: z.string("Password is required.")
        .min(8, "Password must be at least 8 characters.")
        .max(72, "Password must be 72 characters or less.")
});

// POST /users  -> register a new account
router.post("/", validate(registerSchema), async (req, res) => {
    const { name, email, password } = req.body;

    // bcrypt adds a random salt and hashes the password 2^10 times
    const passwordHash = await bcrypt.hash(password, 10);

    try {
        const user = await prisma.user.create({
            data: { name, email, passwordHash },
            select: publicUserFields
        });
        res.status(201).json(user);
    } catch (error) {
        // P2002: the unique constraint on email failed
        if (error.code === "P2002") {
            return res.status(409).json({
                error: "An account with this email already exists.",
                details: { email: "An account with this email already exists." }
            });
        }
        throw error;
    }
});

// GET /users/me  -> the logged-in user's own profile (needs a token)
router.get("/me", requireAuth, async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { ...publicUserFields, _count: { select: { coursework: true } } }
    });
    res.json(user);
});

export default router;
