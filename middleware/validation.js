// validate(schema) checks req.body with a Zod schema before the route runs.
// Invalid input never reaches the database: the client gets 400 with the
// first message in "error" and every field's message in "details".
const validate = (schema) => {
    return (req, res, next) => {
        const result = schema.safeParse(req.body ?? {});

        if (!result.success) {
            const details = {};
            for (const issue of result.error.issues) {
                const field = issue.path.length > 0 ? issue.path.join(".") : "body";
                if (!details[field]) {
                    details[field] = issue.message;
                }
            }
            return res.status(400).json({ error: result.error.issues[0].message, details });
        }

        // Use the cleaned values (trimmed, lower-cased, defaults filled in)
        req.body = result.data;
        next();
    };
};

export default validate;
