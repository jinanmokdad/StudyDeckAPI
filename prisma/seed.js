// Creates two test accounts with sample coursework, so two users can be
// shown side by side. Safe to run again: it resets only these two accounts.
//   npm run seed
import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../lib/prismaClient.js";

const PASSWORD = "study2026";

const accounts = [
    {
        name: "Jinan",
        email: "student@studydeck.com",
        coursework: [
            { title: "Final project: StudyDeck full-stack app", course: "CSC 0279 Mobile Application Development", type: "PROJECT", dueDate: "2027-01-12", weight: 30, status: "IN_PROGRESS", notes: "Express, Prisma, PostgreSQL, JWT. Submit both repos, ZIP and video." },
            { title: "Final exam", course: "CSC 0279 Mobile Application Development", type: "EXAM", dueDate: "2027-01-19", weight: 35, status: "TODO", notes: "Everything from navigation to authentication." },
            { title: "Research paper", course: "ENG 0201 Academic Writing", type: "ASSIGNMENT", dueDate: "2027-01-08", weight: 20, status: "IN_PROGRESS", notes: "2,000 words, APA format." },
            { title: "Quiz 5: Regression", course: "STA 0210 Introduction to Statistics", type: "QUIZ", dueDate: "2027-01-05", weight: 5, status: "TODO", notes: "" },
            { title: "Problem set 6", course: "STA 0210 Introduction to Statistics", type: "ASSIGNMENT", dueDate: "2026-12-15", weight: 5, status: "DONE", notes: "" }
        ]
    },
    {
        name: "Maya",
        email: "maya@studydeck.com",
        coursework: [
            { title: "Marketing case study", course: "MKT 0210 Principles of Marketing", type: "ASSIGNMENT", dueDate: "2027-01-07", weight: 15, status: "TODO", notes: "Group of three." },
            { title: "Accounting midterm", course: "ACC 0201 Financial Accounting", type: "EXAM", dueDate: "2027-01-14", weight: 30, status: "TODO", notes: "Chapters 1-5." }
        ]
    }
];

async function main() {
    const passwordHash = await bcrypt.hash(PASSWORD, 10);

    for (const account of accounts) {
        const user = await prisma.user.upsert({
            where: { email: account.email },
            update: { name: account.name, passwordHash },
            create: { name: account.name, email: account.email, passwordHash }
        });

        await prisma.coursework.deleteMany({ where: { userId: user.id } });
        await prisma.coursework.createMany({
            data: account.coursework.map((item) => ({
                ...item,
                dueDate: new Date(`${item.dueDate}T00:00:00Z`),
                userId: user.id
            }))
        });

        console.log(`Seeded ${account.email} (password: ${PASSWORD}) with ${account.coursework.length} items`);
    }
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
