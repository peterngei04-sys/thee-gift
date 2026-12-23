
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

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

  if (
    typeof token !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)
  ) {
    return res.status(400).send("Invalid gift link");
  }

  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error("Missing Supabase server configuration");
      return res.status(500).send("Server configuration error");
    }

    const supabase = createClient(
      supabaseUrl,
      supabaseKey
    );

    const { data, error } = await supabase.rpc(
      "get_gift_preview",
      { p_token: token }
    );

    if (error) {
  console.error("GIFT_PREVIEW_RPC_ERROR", {
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint,
  });

  return res.status(500).json({
    error: "Gift preview RPC failed",
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint,
  });
}

    if (!data || data.length === 0) {
      return res.status(404).send("Gift link not found");
    }

    const gift = data[0];

    const recipientName =
      gift.full_name?.trim() ||
      gift.username?.trim() ||
      "Someone special";

    const title = `A Little Surprise for ${recipientName}! 🎁`;

    const description =
      `Make ${recipientName}'s day a little more special. ` +
      "Send a heartfelt message, share a memory or leave them a surprise they'll love.";

    const giftUrl = `${SITE_URL}/gift/${encodeURIComponent(token)}`;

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
</head>
<body>
  <p>${escapeHtml(description)}</p>
  <a href="${escapeHtml(giftUrl)}">Open your surprise</a>
</body>
</html>`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(
      req.method === "HEAD" ? "" : html
    );

  } catch (error) {
    console.error("Gift preview unexpected error:", error);
    return res.status(500).send("Something went wrong");
  }
}
