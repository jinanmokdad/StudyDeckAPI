// Last middleware in server.js: every error that a route throws ends up here,
// so the app always gets a JSON response with an "error" message.
const errorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Invalid JSON body." });
    }

    if (error.type === "entity.too.large") {
        return res.status(413).json({ error: "Request body is too large." });
    }

    // P2002: a unique constraint failed (e.g. an email that is already registered)
    if (error.code === "P2002") {
        return res.status(409).json({ error: "This value already exists." });
    }

    // P2025: Prisma found no record to update or delete
    if (error.code === "P2025") {
        return res.status(404).json({ error: "Record not found." });
    }

    console.error(error);
    res.status(500).json({ error: "Internal server error." });
};

export default errorHandler;
