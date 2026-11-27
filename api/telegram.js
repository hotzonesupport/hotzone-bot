// Telegram webhook handler for Hot Zone VIP bot.
// Responds to /start with a welcome message and one button per partner site,
// pulled live from the same Supabase "partners" table the dashboard manages.

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN; // set this in Vercel's Environment Variables
const SUPABASE_URL = "https://gpjptcijunflcaacnklt.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ehr2wgNQHzxkPMiRfEkB1w_cxPMgAkP";
const DASHBOARD_URL = "https://hotzonesupport.github.io/HOTZONE-VIP/";

const WELCOME_TEXT =
  "⚽ Welcome to Hot Zone VIP!\n\nTap below to place a bet with one of our partners, or open the VIP stats dashboard.";

async function getPartners() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/partners?select=name,url&order=created_at.asc`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`
    }
  });
  if (!res.ok) return [];
  return res.json();
}

async function sendMessage(chatId, text, keyboard) {
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      reply_markup: { inline_keyboard: keyboard }
    })
  });
}

// Black Friday: any channel post containing "BLACK FRIDAY" gets these two green buttons.
// Both open @betrx7 with a ready-made message. Remove this block after the promo ends.
const BLACK_FRIDAY_BUTTONS = [
  [{
    text: "🎁 GET 3 MONTHS VIP FREE",
    url: "https://t.me/betrx7?text=Hi%21%20I%20want%203%20months%20of%20VIP%20FREE%20with%20a%20promo%20%F0%9F%94%A5",
    style: "success"
  }],
  [{
    text: "💎 BUY 3 MONTHS VIP – €99",
    url: "https://t.me/betrx7?text=Hi%21%20I%20want%20to%20buy%203%20months%20of%20VIP%20for%20%E2%82%AC99%20%F0%9F%94%A5",
    style: "success"
  }]
];

async function addButtonsToPost(chatId, messageId, keyboard) {
  const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/editMessageReplyMarkup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
      reply_markup: { inline_keyboard: keyboard }
    })
  });
  if (!r.ok) console.error("editMessageReplyMarkup failed:", await r.text());
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(200).send("Hot Zone bot webhook is running.");
    return;
  }

  try {
    const update = req.body;

    const post = update.channel_post;
    const postText = post ? (post.text || post.caption || "") : "";
    if (post && /BLACK\s*FRIDAY/i.test(postText)) {
      await addButtonsToPost(post.chat.id, post.message_id, BLACK_FRIDAY_BUTTONS);
    }

    const message = update.message;
    if (message && message.text && message.text.startsWith("/start")) {
      const partners = await getPartners();

      const keyboard = partners.map(p => [{ text: p.name, url: p.url }]);
      keyboard.push([{ text: "📊 Open VIP Stats", url: DASHBOARD_URL }]);

      await sendMessage(message.chat.id, WELCOME_TEXT, keyboard);
    }
  } catch (err) {
    console.error(err);
  }

  res.status(200).send("ok");
}
