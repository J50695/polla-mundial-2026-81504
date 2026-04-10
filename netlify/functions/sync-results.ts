import { schedule } from "@netlify/functions";

// Runs every 5 minutes during the tournament
// Netlify cron syntax: "*/5 * * * *"
const handler = schedule("*/5 * * * *", async () => {
  const appUrl = process.env.URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const secret = process.env.SYNC_SECRET;

  if (!secret) {
    console.error("SYNC_SECRET not set");
    return { statusCode: 500 };
  }

  try {
    const res = await fetch(`${appUrl}/api/sync-results?secret=${secret}`, {
      method: "GET",
    });

    const data = await res.json();
    console.log("Sync result:", JSON.stringify(data));

    return { statusCode: 200, body: JSON.stringify(data) };
  } catch (err) {
    console.error("Sync function error:", err);
    return { statusCode: 500 };
  }
});

export { handler };
