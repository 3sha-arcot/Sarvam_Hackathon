// Tells Telegram where to send messages. Run once, after the site is deployed with the bot's settings:
//   node --env-file=.env.local scripts/telegram-setup.mjs https://kal-pakka.vercel.app
const site = process.argv[2], token = process.env.TELEGRAM_BOT_TOKEN, secret = process.env.TELEGRAM_WEBHOOK_SECRET;
if (!site?.startsWith("https://") || !token || !secret) {
  console.error("Needs the site's https address, and TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET in .env.local.");
  process.exit(1);
}
const call = async (method, body) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  }).then((r) => r.json());
  if (!res.ok) { console.error(`${method} failed: ${res.description}`); process.exit(1); }
  return res.result;
};
await call("setWebhook", { url: new URL("/api/telegram", site).href, secret_token: secret, allowed_updates: ["message", "callback_query"] });
await call("setMyCommands", { commands: [
  { command: "today", description: "What needs you" }, { command: "list", description: "Everything open" },
  { command: "stop", description: "Disconnect this chat" },
] });
const me = await call("getMe", {});
console.log(`@${me.username} now sends its messages to ${site}.`);
