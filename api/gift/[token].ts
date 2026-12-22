
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

interface Recipient {
  username: string;
  full_name: string | null;
}

interface Occasion {
  occasion_type: string;
  opening_date: string;
  active: boolean | null;
  profiles: Recipient;
}

interface GiftLink {
  token: string;
  occasions: Occasion;
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase server environment variables");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const SITE_URL = "https://thee-gift.vercel.app";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(405).send("Method not allowed");
  }

  const token = req.query.token;

  if (typeof token !== "string") {
    return res.status(400).send("Invalid gift link");
  }

  try {
    const { data, error } = await supabase
      .from("gift_links")
      .select(`
        token,
        occasions!inner (
          occasion_type,
          opening_date,
          active,
          profiles!inner (
            username,
            full_name
          )
        )
      `)
      .eq("token", token)
      .eq("occasions.active", true)
      .maybeSingle<GiftLink>();

    if (error) {
      console.error("Supabase error:", error.message);
      return res.status(500).send("Unable to load gift preview");
    }

    if (!data) {
      return res.status(404).send("Gift link not found");
    }

    const recipient = data.occasions.profiles;

    const recipientName =
      recipient.full_name?.trim() ||
      recipient.username?.trim() ||
      "Someone special";

    const title = `A Little Surprise for ${recipientName}! 🎁`;

    const description =
      `Make ${recipientName}'s day a little more special. ` +
      "Send a heartfelt message, share a memory or leave them a surprise they'll love.";

    const giftUrl =
      `${SITE_URL}/gift/${encodeURIComponent(token)}`;

    const imageUrl = `${SITE_URL}/thee-gift-preview.jpg`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />

  <title>${escapeHtml(title)} | Thee Gift</title>

  <meta name="description" content="${escapeHtml(description)}" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Thee Gift" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(giftUrl)}" />
  <meta property="og:image" content="${escapeHtml(imageUrl)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />

  <meta http-equiv="refresh" content="0;url=${escapeHtml(giftUrl)}" />
</head>
<body>
  <p>${escapeHtml(description)}</p>
  <a href="${escapeHtml(giftUrl)}">Open your surprise</a>
  <script>
    window.location.replace(${JSON.stringify(giftUrl)});
  </script>
</body>
</html>`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(
      req.method === "HEAD" ? "" : html
    );

  } catch (error) {
    console.error("Gift preview error:", error);
    return res.status(500).send("Something went wrong");
  }
}
