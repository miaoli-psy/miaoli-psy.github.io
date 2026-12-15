const answers = ["1T", "2T", "3T", "Others"];
const allowedOrigin = "https://miaoli-psy.github.io";

export default {
    async fetch(request, env) {
        const headers = {
            "Access-Control-Allow-Origin": allowedOrigin,
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
            "Cache-Control": "no-store"
        };
        if (new URL(request.url).pathname !== "/api/t-poll") {
            return new Response(null, { status: 404 });
        }
        if (request.headers.get("Origin") !== allowedOrigin) {
            return new Response(null, { status: 403 });
        }
        if (request.method === "OPTIONS") {
            return new Response(null, { status: 204, headers });
        }
        if (request.method !== "POST") {
            return new Response(null, { status: 405, headers });
        }
        if (request.headers.get("Content-Type") !== "application/json") {
            return new Response(null, { status: 415, headers });
        }
        const ballot = await request.json().catch(() => null);
        if (typeof ballot?.id !== "string" || !/^[0-9a-f-]{36}$/.test(ballot.id) || !answers.includes(ballot.answer)) {
            return new Response(null, { status: 400, headers });
        }

        const db = env.DB;
        const [, selected, totals] = await db.batch([
            db.prepare("INSERT INTO votes (id, answer) VALUES (?, ?) ON CONFLICT(id) DO NOTHING").bind(ballot.id, ballot.answer),
            db.prepare("SELECT answer FROM votes WHERE id = ?").bind(ballot.id),
            db.prepare("SELECT answer, count FROM totals")
        ]);
        const counts = Object.fromEntries(answers.map(answer => [answer, 0]));
        for (const row of totals.results) counts[row.answer] = row.count;
        return Response.json({ selected: selected.results[0].answer, counts }, { headers });
    }
};
