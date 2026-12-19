import * as z from "zod";

export const COURSEWORK_TYPES = ["ASSIGNMENT", "QUIZ", "PROJECT", "EXAM"];
export const COURSEWORK_STATUSES = ["TODO", "IN_PROGRESS", "DONE"];

// "2026-11-24" -> true only for a real calendar date
function isRealDate(text) {
    const date = new Date(`${text}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

const title = z.string("Title is required.").trim()
    .min(1, "Title is required.")
    .max(80, "Keep the title under 80 characters.");

const course = z.string("Course is required.").trim()
    .min(1, "Course is required.")
    .max(80, "Keep the course name under 80 characters.");

const type = z.enum(COURSEWORK_TYPES, { error: "Type must be ASSIGNMENT, QUIZ, PROJECT or EXAM." });

const status = z.enum(COURSEWORK_STATUSES, { error: "Status must be TODO, IN_PROGRESS or DONE." });

// Arrives as "YYYY-MM-DD", saved as a Date (the column is a DATE)
const dueDate = z.string("Due date is required.").trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD for the due date.")
    .refine(isRealDate, "The due date is not a real calendar date.")
    .transform((text) => new Date(`${text}T00:00:00Z`));

const weight = z.number("Weight must be a number.")
    .min(0, "Weight must be between 0 and 100.")
    .max(100, "Weight must be between 0 and 100.");

const notes = z.string("Notes must be text.").trim().max(300, "Keep notes under 300 characters.");

// POST: everything except status and notes is required.
// strictObject rejects unknown fields such as "userId" or "id".
export const createCourseworkSchema = z.strictObject({
    title,
    course,
    type,
    dueDate,
    weight,
    status: status.default("TODO"),
    notes: notes.default("")
});

// PATCH: any field can be sent, but at least one.
export const updateCourseworkSchema = z.strictObject({
    title: title.optional(),
    course: course.optional(),
    type: type.optional(),
    dueDate: dueDate.optional(),
    weight: weight.optional(),
    status: status.optional(),
    notes: notes.optional()
}).refine((data) => Object.keys(data).length > 0, { message: "Send at least one field to update." });

// GET /coursework?search=&status=
export const listQuerySchema = z.object({
    search: z.string().trim().max(80).optional(),
    status: status.optional()
});

// What the API sends back for one item (dueDate as "YYYY-MM-DD")
export function toCourseworkResponse(item) {
    return {
        id: item.id,
        title: item.title,
        course: item.course,
        type: item.type,
        dueDate: item.dueDate.toISOString().slice(0, 10),
        weight: item.weight,
        status: item.status,
        notes: item.notes,
        userId: item.userId,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt
    };
}
