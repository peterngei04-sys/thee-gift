
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

const SITE_URL = "https://thee-gift.vercel.app";

interface OccasionPreview {
  title: (name: string) => string;
  description: (name: string) => string;
  image: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeOccasion(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const occasionPreviews: Record<string, OccasionPreview> = {
  birthday: {
    title: (name) => `It's ${name}'s Birthday! 🎂`,
    description: (name) =>
      `It's ${name}'s special day! Got a birthday surprise? ` +
      `Leave a gift, share a memory or send a heartfelt birthday message.`,
    image: "/previews/birthday.jpg",
  },

  christmas: {
    title: (name) => `Make ${name}'s Christmas Magical! 🎄`,
    description: (name) =>
      `The season of giving is here! Drop ${name} a Christmas surprise ` +
      `and spread some festive joy.`,
    image: "/previews/christmas.jpg",
  },

  graduation: {
    title: (name) => `Celebrate ${name}'s Big Achievement! 🎓`,
    description: (name) =>
      `${name} has made it! Celebrate this amazing milestone with ` +
      `a thoughtful gift or heartfelt congratulatory message.`,
    image: "/previews/graduation.jpg",
  },

  anniversary: {
    title: (name) => `A Special Anniversary for ${name}! ❤️`,
    description: (name) =>
      `Celebrate the memories, love and special moments. ` +
      `Leave ${name} something meaningful.`,
    image: "/previews/anniversary.jpg",
  },

  valentines: {
    title: (name) => `A Valentine's Surprise for ${name}! 💝`,
    description: (name) =>
      `Make Valentine's Day special for ${name}. ` +
      `Share a thoughtful message or a lovely surprise.`,
    image: "/previews/valentines.jpg",
  },

  wedding: {
    title: (name) => `Celebrate ${name}'s Special Day! 💍`,
    description: (name) =>
      `Celebrate love and a beautiful new chapter. ` +
      `Leave ${name} a special wedding surprise.`,
    image: "/previews/wedding.jpg",
  },

  newyear: {
    title: (name) => `A New Year Surprise for ${name}! ✨`,
    description: (name) =>
      `Welcome a fresh beginning with ${name}. ` +
      `Send your wishes and share a little New Year joy.`,
    image: "/previews/new-year.jpg",
  },
};

function getOccasionPreview(occasionType: string): OccasionPreview {
  const normalized = normalizeOccasion(occasionType);

  if (normalized.includes("birthday")) {
    return occasionPreviews.birthday;
  }

  if (normalized.includes("christmas")) {
    return occasionPreviews.christmas;
  }

  if (normalized.includes("graduat")) {
    return occasionPreviews.graduation;
  }

  if (normalized.includes("anniversary")) {
    return occasionPreviews.anniversary;
  }

  if (
    normalized.includes("valentine") ||
    normalized.includes("valentines")
  ) {
    return occasionPreviews.valentines;
  }

  if (normalized.includes("wedding")) {
    return occasionPreviews.wedding;
  }

  if (normalized.includes("new year")) {
    return occasionPreviews.newyear;
  }

  return {
    title: (name) => `A Little Surprise for ${name}! 🎁`,
    description: (name) =>
      `Make ${name}'s day a little more special. ` +
      `Send a heartfelt message, share a memory or leave a surprise they'll love.`,
    image: "/thee-gift-preview.jpg",
  };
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
    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !supabaseKey) {
      console.error("Missing Supabase configuration");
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
      console.error("Gift preview RPC failed:", error.message);
      return res.status(500).send("Unable to load gift preview");
    }

    if (!data || data.length === 0) {
      return res.status(404).send("Gift link not found");
    }

    const gift = data[0];

    const recipientName =
      gift.full_name?.trim() ||
      gift.username?.trim() ||
      "Someone special";

    const occasionType = String(
      gift.occasion_type || ""
    );

    const preview = getOccasionPreview(occasionType);

    const title = preview.title(recipientName);
    const description = preview.description(recipientName);

    const giftUrl =
      `${SITE_URL}/gift/${encodeURIComponent(token)}`;

    const imageUrl =
      `${SITE_URL}${preview.image}`;

    const safeTitle = escapeHtml(title);
    const safeDescription = escapeHtml(description);
    const safeGiftUrl = escapeHtml(giftUrl);
    const safeImageUrl = escapeHtml(imageUrl);

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />

  <title>${safeTitle} | Thee Gift</title>

  <meta name="description" content="${safeDescription}" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Thee Gift" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDescription}" />
  <meta property="og:url" content="${safeGiftUrl}" />
  <meta property="og:image" content="${safeImageUrl}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDescription}" />
  <meta name="twitter:image" content="${safeImageUrl}" />

  <meta name="theme-color" content="#171717" />
</head>

<body>
  <main>
    <h1>${safeTitle}</h1>
    <p>${safeDescription}</p>
    <a href="${safeGiftUrl}">Open your surprise</a>
  </main>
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
