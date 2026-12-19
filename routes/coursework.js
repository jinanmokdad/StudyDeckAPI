import express from "express";
import validate from "../middleware/validation.js";
import prisma from "../lib/prismaClient.js";
import {
    createCourseworkSchema,
    updateCourseworkSchema,
    listQuerySchema,
    toCourseworkResponse
} from "../lib/coursework.js";

// Every route in this file runs after requireAuth (see server.js),
// so req.user is always the logged-in user.
const router = express.Router();

function parseId(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        res.status(400).json({ error: "Invalid coursework ID." });
        return null;
    }
    return id;
}

// Ownership check used by GET one, PATCH and DELETE.
// 404 if the item doesn't exist, 403 if it belongs to someone else.
// Changing the ID in the URL is therefore not enough to touch another user's data.
async function findOwnedCoursework(id, req, res) {
    const item = await prisma.coursework.findUnique({ where: { id } });

    if (!item) {
        res.status(404).json({ error: "Coursework not found." });
        return null;
    }

    if (item.userId !== req.user.id) {
        res.status(403).json({ error: "You can only view or change your own coursework." });
        return null;
    }

    return item;
}

function duplicateResponse(res, title) {
    return res.status(409).json({
        error: `You already have "${title}" in this course.`,
        details: { title: "You already have an item with this title in this course." }
    });
}

// GET /coursework  -> only the logged-in user's items, earliest due date first
router.get("/", async (req, res) => {
    const query = listQuerySchema.safeParse(req.query);
    if (!query.success) {
        return res.status(400).json({ error: query.error.issues[0].message });
    }
    const { search, status } = query.data;

    const where = { userId: req.user.id };
    if (status) {
        where.status = status;
    }
    if (search) {
        where.OR = [
            { title: { contains: search, mode: "insensitive" } },
            { course: { contains: search, mode: "insensitive" } }
        ];
    }

    const items = await prisma.coursework.findMany({
        where,
        orderBy: [{ dueDate: "asc" }, { id: "asc" }]
    });

    res.json(items.map(toCourseworkResponse));
});

// GET /coursework/:id  -> one item's details
router.get("/:id", async (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;

    const item = await findOwnedCoursework(id, req, res);
    if (!item) return;

    res.json(toCourseworkResponse(item));
});

// POST /coursework  -> create an item owned by the logged-in user
router.post("/", validate(createCourseworkSchema), async (req, res) => {
    try {
        const item = await prisma.coursework.create({
            // userId comes from the token, never from the request body
            data: { ...req.body, userId: req.user.id }
        });
        res.status(201).json(toCourseworkResponse(item));
    } catch (error) {
        if (error.code === "P2002") return duplicateResponse(res, req.body.title);
        throw error;
    }
});

// PATCH /coursework/:id  -> update some fields of your own item
router.patch("/:id", validate(updateCourseworkSchema), async (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;

    const existing = await findOwnedCoursework(id, req, res);
    if (!existing) return;

    try {
        const item = await prisma.coursework.update({
            // userId in the where clause as a second safety net
            where: { id, userId: req.user.id },
            data: req.body
        });
        res.json(toCourseworkResponse(item));
    } catch (error) {
        if (error.code === "P2002") return duplicateResponse(res, req.body.title ?? existing.title);
        throw error;
    }
});

// DELETE /coursework/:id  -> delete your own item
router.delete("/:id", async (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;

    const existing = await findOwnedCoursework(id, req, res);
    if (!existing) return;

    await prisma.coursework.delete({ where: { id, userId: req.user.id } });
    res.status(204).end();
});

export default router;
