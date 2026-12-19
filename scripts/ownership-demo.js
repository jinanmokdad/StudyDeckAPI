// Shows that one user cannot change another user's coursework.
// Run it while the API is running:   npm run demo:ownership
// It logs in as two users, takes one of User A's items, and has User B
// try to read, edit and delete it by putting that ID in the request.
const API = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}`;

const userA = { email: process.env.USER_A || "student@studydeck.com", password: process.env.PASS_A || "study2026" };
const userB = { email: process.env.USER_B || "maya@studydeck.com", password: process.env.PASS_B || "study2026" };

async function request(method, path, { token, body } = {}) {
    const response = await fetch(`${API}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: body ? JSON.stringify(body) : undefined
    });
    const text = await response.text();
    return { status: response.status, data: text ? JSON.parse(text) : null };
}

async function logIn(user) {
    const result = await request("POST", "/auth", { body: user });
    if (result.status !== 200) {
        throw new Error(`Could not log in as ${user.email}: ${result.data?.error}. Run "npm run seed" first.`);
    }
    return result.data.token;
}

function show(label, result) {
    console.log(`${label}\n   -> ${result.status} ${JSON.stringify(result.data)}\n`);
}

const tokenA = await logIn(userA);
const tokenB = await logIn(userB);

const listA = await request("GET", "/coursework", { token: tokenA });
if (listA.data.length === 0) {
    throw new Error(`${userA.email} has no coursework. Add one in the app or run "npm run seed".`);
}
const item = listA.data[0];
console.log(`${userA.email} owns coursework #${item.id}: "${item.title}"\n`);

show(`${userB.email}: GET /coursework/${item.id}`, await request("GET", `/coursework/${item.id}`, { token: tokenB }));
show(`${userB.email}: PATCH /coursework/${item.id} { weight: 0 }`, await request("PATCH", `/coursework/${item.id}`, { token: tokenB, body: { weight: 0 } }));
show(`${userB.email}: DELETE /coursework/${item.id}`, await request("DELETE", `/coursework/${item.id}`, { token: tokenB }));
show(`No token: PATCH /coursework/${item.id}`, await request("PATCH", `/coursework/${item.id}`, { body: { weight: 0 } }));

const after = await request("GET", `/coursework/${item.id}`, { token: tokenA });
console.log(`${userA.email}'s item is unchanged: weight ${after.data.weight}, still exists (${after.status})`);
