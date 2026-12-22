import { useCallback, useEffect, useState, type CSSProperties } from "react";
import {
  Gift, LogOut, Plus, Heart, Cake, PartyPopper, Copy, CalendarDays,
  Loader2, GraduationCap, Sparkles, LockKeyhole, Clock, Stars,
  WandSparkles, MailOpen, Check, X, TreePine, Crown,
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import { supabase } from "../lib/supabase";
import "./Dashboard.css";

type Occasion = {
  id: string;
  occasion_type: string;
  opening_date: string;
  active: boolean;
  token?: string;
};

type ReceivedGift = {
  id: string;
  occasion_id: string;
  sender_name: string | null;
  sender_hint: string | null;
  message: string;
  created_at: string;
  opened_at: string | null;
};

type GiftFilter = "all" | "unread" | "read";

const standardOccasions = [
  "Birthday",
  "Christmas",
  "New Year",
  "Valentine's Day",
  "Mother's Day",
  "Graduation",
  "Anniversary",
];

const occasionStyles: Record<
  string,
  { icon: typeof Gift; color: string; gradient: string }
> = {
  birthday: {
    icon: Cake,
    color: "#FF8A65",
    gradient: "linear-gradient(135deg,#FF8A65,#F4518C)",
  },
  christmas: {
    icon: Gift,
    color: "#54D6A0",
    gradient: "linear-gradient(135deg,#20B98A,#087F8C)",
  },
  "new year": {
    icon: PartyPopper,
    color: "#FFC76A",
    gradient: "linear-gradient(135deg,#F6A93B,#E66B85)",
  },
  "valentine's day": {
    icon: Heart,
    color: "#FF75A8",
    gradient: "linear-gradient(135deg,#F45D93,#A34BDF)",
  },
  "mother's day": {
    icon: Heart,
    color: "#F2A0C5",
    gradient: "linear-gradient(135deg,#E77BAE,#9D65D9)",
  },
  graduation: {
    icon: GraduationCap,
    color: "#7FA8FF",
    gradient: "linear-gradient(135deg,#4E80F5,#8064E8)",
  },
  anniversary: {
    icon: Heart,
    color: "#E9A3FF",
    gradient: "linear-gradient(135deg,#A65CE0,#E66B9A)",
  },
};

function getTodayDate() {
  const date = new Date();

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function getNextOccasionDate(name: string) {
  const today = new Date();

  const dates: Record<string, [number, number]> = {
    Christmas: [11, 25],
    "New Year": [0, 1],
    "Valentine's Day": [1, 14],
  };

  const knownDate = dates[name];

  if (!knownDate) return getTodayDate();

  let date = new Date(today.getFullYear(), knownDate[0], knownDate[1]);

  if (date < today) {
    date = new Date(today.getFullYear() + 1, knownDate[0], knownDate[1]);
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getGiftTheme(occasionName: string) {
  const name = occasionName.toLowerCase();

  if (name.includes("christmas")) {
    return {
      emoji: "🎅",
      title: "A Christmas surprise",
      subtitle: "A little festive magic is waiting.",
      className: "theme-christmas",
      icon: TreePine,
    };
  }

  if (name.includes("birthday")) {
    return {
      emoji: "🎂",
      title: "A birthday surprise",
      subtitle: "Someone made your special day sweeter.",
      className: "theme-birthday",
      icon: Cake,
    };
  }

  if (name.includes("valentine")) {
    return {
      emoji: "💝",
      title: "A little love note",
      subtitle: "Someone sent a little love your way.",
      className: "theme-valentine",
      icon: Heart,
    };
  }

  if (name.includes("graduation")) {
    return {
      emoji: "🎓",
      title: "A graduation surprise",
      subtitle: "A little celebration for your achievement.",
      className: "theme-graduation",
      icon: GraduationCap,
    };
  }

  if (name.includes("new year")) {
    return {
      emoji: "🎆",
      title: "A New Year surprise",
      subtitle: "A little sparkle for the year ahead.",
      className: "theme-newyear",
      icon: PartyPopper,
    };
  }

  if (name.includes("mother")) {
    return {
      emoji: "🌷",
      title: "A special appreciation",
      subtitle: "A thoughtful message just for you.",
      className: "theme-mothers",
      icon: Heart,
    };
  }

  if (name.includes("anniversary")) {
    return {
      emoji: "🥂",
      title: "An anniversary surprise",
      subtitle: "A moment worth celebrating.",
      className: "theme-anniversary",
      icon: Crown,
    };
  }

  return {
    emoji: "🎁",
    title: "A little surprise",
    subtitle: "Someone has left something thoughtful for you.",
    className: "theme-default",
    icon: Gift,
  };
}

export default function Dashboard() {
  const { user, signOut } = useAuth();

  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [gifts, setGifts] = useState<ReceivedGift[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedOccasion, setSelectedOccasion] = useState("Birthday");
  const [selectedDate, setSelectedDate] = useState(getTodayDate());

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDate, setCustomDate] = useState(getTodayDate());

  const [openingGiftId, setOpeningGiftId] = useState<string | null>(null);
  const [selectedGift, setSelectedGift] = useState<ReceivedGift | null>(null);
  const [giftFilter, setGiftFilter] = useState<GiftFilter>("all");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const username =
    user?.user_metadata?.username ||
    user?.email?.split("@")[0] ||
    "friend";

  const fetchOccasions = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setError("");

    try {
      const { data: occasionData, error: occasionError } = await supabase
        .from("occasions")
        .select("id, occasion_type, opening_date, active")
        .eq("user_id", user.id)
        .eq("active", true)
        .order("opening_date", { ascending: true });

      if (occasionError) throw occasionError;

      if (!occasionData?.length) {
        setOccasions([]);
        setGifts([]);
        return;
      }

      const occasionIds = occasionData.map((occasion) => occasion.id);

      const { data: linkData, error: linkError } = await supabase
        .from("gift_links")
        .select("id, occasion_id, token")
        .in("occasion_id", occasionIds);

      if (linkError) throw linkError;

      const { data: giftData, error: giftError } = await supabase
        .from("gifts")
        .select(
          "id, occasion_id, sender_name, sender_hint, message, created_at, opened_at"
        )
        .in("occasion_id", occasionIds)
        .order("created_at", { ascending: false });

      if (giftError) throw giftError;

      setOccasions(
        occasionData.map((occasion) => ({
          ...occasion,
          token: linkData?.find(
            (item) => item.occasion_id === occasion.id
          )?.token,
        }))
      );

      setGifts((giftData || []) as ReceivedGift[]);
    } catch (err) {
      console.error("Dashboard loading error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "We could not load your dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;

    Promise.resolve().then(() => {
      if (!cancelled) void fetchOccasions();
    });

    return () => {
      cancelled = true;
    };
  }, [fetchOccasions]);

  const getMyLink = async (occasionName: string, date: string) => {
    if (!user) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { data: existingOccasion, error: searchError } = await supabase
        .from("occasions")
        .select("id")
        .eq("user_id", user.id)
        .eq("occasion_type", occasionName)
        .maybeSingle();

      if (searchError) throw searchError;

      let occasionId = existingOccasion?.id;

      if (occasionId) {
        const { error: updateError } = await supabase
          .from("occasions")
          .update({
            opening_date: date,
            active: true,
          })
          .eq("id", occasionId);

        if (updateError) throw updateError;
      } else {
        const { data: newOccasion, error: insertError } = await supabase
          .from("occasions")
          .insert({
            user_id: user.id,
            occasion_type: occasionName,
            opening_date: date,
            active: true,
          })
          .select("id")
          .single();

        if (insertError) throw insertError;

        occasionId = newOccasion.id;
      }

      const { data: existingLink, error: linkSearchError } = await supabase
        .from("gift_links")
        .select("token")
        .eq("occasion_id", occasionId)
        .maybeSingle();

      if (linkSearchError) throw linkSearchError;

      let token = existingLink?.token;

      if (!token) {
        const { data: newLink, error: createLinkError } = await supabase
          .from("gift_links")
          .insert({ occasion_id: occasionId })
          .select("token")
          .single();

        if (createLinkError) throw createLinkError;

        token = newLink.token;
      }

      if (!token) {
        throw new Error("We could not create your gifting link.");
      }

      await navigator.clipboard.writeText(
        `${window.location.origin}/gift/${token}`
      );

      setSuccess("Your gifting link is ready and has been copied!");

      await fetchOccasions();
    } catch (err) {
      console.error("Gift link error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating your link."
      );
    } finally {
      setSaving(false);
    }
  };

  const copyLink = async (token: string) => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/gift/${token}`
      );

      setSuccess("Your link has been copied!");
    } catch {
      setError("Unable to copy your link.");
    }
  };

  const openGift = (gift: ReceivedGift) => {
    if (gift.opened_at) {
      setSelectedGift(gift);
      return;
    }

    if (openingGiftId) return;

    setOpeningGiftId(gift.id);

    window.setTimeout(() => {
      void (async () => {
        try {
          const openedAt = new Date().toISOString();

          const { data, error: updateError } = await supabase
            .from("gifts")
            .update({ opened_at: openedAt })
            .eq("id", gift.id)
            .is("opened_at", null)
            .select("id, opened_at")
            .maybeSingle();

          if (updateError) throw updateError;

          if (!data) {
            throw new Error(
              "The gift could not be marked as read. Please check the gifts update policy."
            );
          }

          const finalOpenedAt = data.opened_at || openedAt;

          const updatedGift = {
            ...gift,
            opened_at: finalOpenedAt,
          };

          setGifts((current) =>
            current.map((item) =>
              item.id === gift.id ? updatedGift : item
            )
          );

          setSelectedGift(updatedGift);
        } catch (err) {
          console.error("Could not mark gift as read:", err);

          setError(
            err instanceof Error
              ? err.message
              : "We couldn't open this gift. Please try again."
          );
        } finally {
          setOpeningGiftId(null);
        }
      })();
    }, 850);
  };

  const selectTab = (name: string) => {
    setSelectedOccasion(name);
    setSelectedDate(getNextOccasionDate(name));
    setShowCustomForm(false);
    setError("");
    setSuccess("");
  };

  const addCustomOccasion = () => {
    if (!customName.trim()) {
      setError("Please enter an occasion name.");
      return;
    }

    setSelectedOccasion(customName.trim());
    setSelectedDate(customDate);
    setShowCustomForm(false);
    setError("");
    setSuccess("");
  };

  const selectedStyle =
    occasionStyles[selectedOccasion.toLowerCase()] || {
      icon: Sparkles,
      color: "#B79BFF",
      gradient: "linear-gradient(135deg,#7148E8,#2F8CEB)",
    };

  const SelectedIcon = selectedStyle.icon;
  const today = getTodayDate();

  const allGifts = gifts;
  const unreadCount = allGifts.filter((gift) => !gift.opened_at).length;
  const readCount = allGifts.length - unreadCount;

  return (
    <main className="dashboard">
      <div className="aurora aurora-one" />
      <div className="aurora aurora-two" />
      <div className="aurora aurora-three" />
      <div className="dashboard-stars" />

      <div className="dashboard-shell">
        <header className="dashboard-header">
          <a href="/dashboard" className="brand-logo">
            <span className="brand-icon">
              <Gift size={25} />
            </span>

            <span>
              <strong>Thee Gift</strong>
              <small>GIVE A LITTLE MAGIC</small>
            </span>
          </a>

          <button
            className="logout-btn"
            onClick={() => void signOut()}
          >
            <LogOut size={17} />
            <span>Sign out</span>
          </button>
        </header>

        <section className="welcome-section">
          <div className="welcome-copy">
            <span className="eyebrow">
              <Sparkles size={15} /> YOUR PERSONAL GIFTING SPACE
            </span>

            <h1>
              Hello, <span>{username}</span>.
              <br />
              Let the magic begin.
            </h1>

            <p>
              Every occasion deserves a little surprise. Create your
              gifting links and let the thoughtful messages find you.
            </p>
          </div>

          <div className="welcome-art">
            <div className="welcome-art-ring" />
            <div className="welcome-art-glow" />

            <div className="welcome-gift">
              <Gift size={76} strokeWidth={1.35} />
            </div>

            <Sparkles
              className="welcome-sparkle sparkle-a"
              size={25}
            />

            <Stars
              className="welcome-sparkle sparkle-b"
              size={20}
            />

            <Heart
              className="welcome-sparkle sparkle-c"
              size={22}
            />
          </div>
        </section>

        <section className="gift-link-card">
          <div className="hero-glow" />

          <div className="hero-content">
            <span className="hero-label">
              <WandSparkles size={16} /> YOUR GIFTING JOURNEY
            </span>

            <h2>Make someone's day unforgettable.</h2>

            <p>
              Create a personal link for your occasion. Share it with
              friends and family so they can leave you a message.
            </p>

            <div className="gift-instructions">
              <div>
                <span className="instruction-number">01</span>
                <span>Create an occasion</span>
              </div>

              <div>
                <span className="instruction-number">02</span>
                <span>Share your unique link</span>
              </div>

              <div>
                <span className="instruction-number">03</span>
                <span>Open your surprises</span>
              </div>
            </div>
          </div>

          <div className="hero-decoration">
            <div className="hero-gift">
              <Gift size={78} strokeWidth={1.3} />
            </div>

            <Sparkles className="hero-sparkle hero-sparkle-one" />
            <Stars className="hero-sparkle hero-sparkle-two" />
            <Heart className="hero-sparkle hero-sparkle-three" />
          </div>
        </section>

        <section className="occasion-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">MAKE IT PERSONAL</span>
              <h2>Choose your occasion</h2>
              <p>Pick a moment worth celebrating.</p>
            </div>

            <span className="section-heading-icon">
              <CalendarDays size={25} />
            </span>
          </div>

          <div className="occasion-tabs">
            {standardOccasions.map((name) => {
              const style = occasionStyles[name.toLowerCase()];
              const TabIcon = style?.icon || Sparkles;

              return (
                <button
                  key={name}
                  className={`occasion-tab ${
                    selectedOccasion === name && !showCustomForm
                      ? "active"
                      : ""
                  }`}
                  onClick={() => selectTab(name)}
                  style={
                    {
                      "--occasion-color": style?.color || "#B79BFF",
                      "--occasion-gradient":
                        style?.gradient ||
                        "linear-gradient(135deg,#7148E8,#2F8CEB)",
                    } as CSSProperties
                  }
                >
                  <span className="occasion-tab-icon">
                    <TabIcon size={21} strokeWidth={2} />
                  </span>

                  <span>{name}</span>
                </button>
              );
            })}

            <button
              className={`occasion-tab custom-tab ${
                showCustomForm ? "active" : ""
              }`}
              onClick={() => {
                setShowCustomForm(true);
                setError("");
                setSuccess("");
              }}
            >
              <span className="occasion-tab-icon">
                <Plus size={21} />
              </span>

              <span>Custom</span>
            </button>
          </div>

          {!showCustomForm ? (
            <div className="occasion-detail">
              <div
                className="occasion-icon"
                style={{ background: selectedStyle.gradient }}
              >
                <SelectedIcon size={34} />
              </div>

              <div className="occasion-detail-content">
                <span className="detail-eyebrow">
                  YOUR SELECTED MOMENT
                </span>

                <h3>{selectedOccasion}</h3>

                <p>Choose when you would like your gifts to unlock.</p>
              </div>

              <div className="occasion-date-field">
                <label htmlFor="occasion-date">Opening date</label>

                <div className="date-input-wrap">
                  <CalendarDays size={18} />

                  <input
                    id="occasion-date"
                    type="date"
                    min={today}
                    value={selectedDate}
                    onChange={(event) =>
                      setSelectedDate(event.target.value)
                    }
                  />
                </div>
              </div>

              <button
                className="get-my-link-btn"
                disabled={saving || !selectedDate}
                onClick={() =>
                  void getMyLink(selectedOccasion, selectedDate)
                }
              >
                {saving ? (
                  <Loader2 className="spin" size={19} />
                ) : (
                  <Sparkles size={19} />
                )}

                {saving ? "Creating..." : "Create my gift link"}
              </button>
            </div>
          ) : (
            <div className="occasion-detail custom-detail">
              <div className="occasion-icon custom-occasion-icon">
                <Sparkles size={34} />
              </div>

              <div className="occasion-detail-content">
                <span className="detail-eyebrow">
                  MAKE YOUR OWN MOMENT
                </span>

                <h3>Something special</h3>

                <p>
                  Name your occasion and choose its opening date.
                </p>
              </div>

              <div className="occasion-date-field custom-fields">
                <label htmlFor="custom-name">Occasion name</label>

                <input
                  id="custom-name"
                  type="text"
                  placeholder="e.g. My special day"
                  value={customName}
                  onChange={(event) =>
                    setCustomName(event.target.value)
                  }
                />

                <label htmlFor="custom-date">Opening date</label>

                <input
                  id="custom-date"
                  type="date"
                  min={today}
                  value={customDate}
                  onChange={(event) =>
                    setCustomDate(event.target.value)
                  }
                />
              </div>

              <div className="custom-actions">
                <button
                  className="cancel-custom-btn"
                  onClick={() => setShowCustomForm(false)}
                >
                  Cancel
                </button>

                <button
                  className="get-my-link-btn"
                  disabled={saving || !customName.trim()}
                  onClick={addCustomOccasion}
                >
                  <Check size={18} />
                  Continue
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="dashboard-feedback error">
              <X size={18} />
              {error}
            </div>
          )}

          {success && (
            <div className="dashboard-feedback success">
              <Check size={18} />
              {success}
            </div>
          )}
        </section>

        <section className="saved-occasions">
          <div className="saved-heading">
            <div>
              <span className="eyebrow">YOUR COLLECTION</span>
              <h2>Your occasions</h2>
            </div>

            <span className="occasion-count">
              {occasions.length}{" "}
              {occasions.length === 1 ? "occasion" : "occasions"}
            </span>
          </div>

          {loading ? (
            <div className="dashboard-loading">
              <Loader2 className="spin" size={28} />
              <span>Preparing your gifting space...</span>
            </div>
          ) : occasions.length === 0 ? (
            <div className="empty-occasions">
              <div className="empty-icon">
                <CalendarDays size={35} />
              </div>

              <h3>Your story starts here.</h3>

              <p>
                Create your first occasion and share your personal
                gifting link.
              </p>
            </div>
          ) : (
            <div className="occasion-grid">
              {occasions.map((occasion) => {
                const style =
                  occasionStyles[occasion.occasion_type.toLowerCase()] ||
                  occasionStyles.birthday;

                const OccasionIcon = style.icon;

                return (
                  <article className="occasion-card" key={occasion.id}>
                    <div
                      className="occasion-card-icon"
                      style={{ background: style.gradient }}
                    >
                      <OccasionIcon size={28} />
                    </div>

                    <div className="occasion-card-content">
                      <h3>{occasion.occasion_type}</h3>

                      <p>
                        <CalendarDays size={14} />
                        {formatDate(occasion.opening_date)}
                      </p>
                    </div>

                    {occasion.token ? (
                      <button
                        className="occasion-copy-btn"
                        onClick={() =>
                          void copyLink(occasion.token!)
                        }
                        title="Copy gifting link"
                      >
                        <Copy size={18} />
                      </button>
                    ) : (
                      <span className="occasion-no-link">
                        <LockKeyhole size={17} />
                      </span>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="received-section">
          <div className="received-heading">
            <div>
              <span className="eyebrow">
                THE MOMENTS YOU'VE RECEIVED
              </span>

              <h2>Your gifts</h2>

              <p>
                Every unopened gift is a little mystery. Open it when
                you're ready.
              </p>
            </div>

            <div className="received-heading-icon">
              <MailOpen size={27} />
            </div>
          </div>

          <div className="gift-filter-bar">
            <button
              className={giftFilter === "all" ? "active" : ""}
              onClick={() => setGiftFilter("all")}
            >
              All <span>{allGifts.length}</span>
            </button>

            <button
              className={giftFilter === "unread" ? "active" : ""}
              onClick={() => setGiftFilter("unread")}
            >
              Unread <span>{unreadCount}</span>
            </button>

            <button
              className={giftFilter === "read" ? "active" : ""}
              onClick={() => setGiftFilter("read")}
            >
              Read <span>{readCount}</span>
            </button>
          </div>

          {loading ? (
            <div className="dashboard-loading">
              <Loader2 className="spin" size={28} />
              <span>Finding your gifts...</span>
            </div>
          ) : occasions.length === 0 ? (
            <div className="no-gifts-yet">
              <Gift size={38} />
              <h3>Your surprises will appear here.</h3>
              <p>
                Create an occasion and share its link to receive gifts.
              </p>
            </div>
          ) : (
            <div className="received-occasion-list">
              {occasions.map((occasion) => {
                const occasionGifts = gifts.filter((gift) => {
                  if (gift.occasion_id !== occasion.id) return false;

                  if (giftFilter === "unread") {
                    return !gift.opened_at;
                  }

                  if (giftFilter === "read") {
                    return Boolean(gift.opened_at);
                  }

                  return true;
                });

                const totalForOccasion = gifts.filter(
                  (gift) => gift.occasion_id === occasion.id
                ).length;

                const isUnlocked = occasion.opening_date <= today;
                const theme = getGiftTheme(occasion.occasion_type);

                return (
                  <div className="received-occasion" key={occasion.id}>
                    <div className="received-occasion-heading">
                      <div>
                        <h3>{occasion.occasion_type}</h3>

                        <span>
                          <CalendarDays size={14} />
                          {formatDate(occasion.opening_date)}
                        </span>
                      </div>

                      {isUnlocked ? (
                        <span className="unlocked-status">
                          <MailOpen size={15} />
                          Unlocked
                        </span>
                      ) : (
                        <span className="locked-status">
                          <LockKeyhole size={15} />
                          Opens later
                        </span>
                      )}
                    </div>

                    {!isUnlocked ? (
                      <div className="locked-gift">
                        <div className="locked-gift-icon">
                          <LockKeyhole size={32} />
                        </div>

                        <div>
                          <h4>Your gifts are waiting.</h4>

                          <p>
                            Your messages will be revealed on{" "}
                            {formatDate(occasion.opening_date)}.
                          </p>
                        </div>

                        <div className="locked-clock">
                          <Clock size={23} />
                        </div>
                      </div>
                    ) : totalForOccasion === 0 ? (
                      <div className="no-gifts-yet">
                        <Gift size={32} />
                        <h4>No gifts just yet.</h4>

                        <p>
                          Your occasion is ready. Share your link to
                          invite messages.
                        </p>
                      </div>
                    ) : occasionGifts.length === 0 ? (
                      <div className="gift-filter-empty">
                        <MailOpen size={25} />
                        <span>No {giftFilter} gifts in this occasion.</span>
                      </div>
                    ) : (
                      <div className="received-gifts-grid">
                        {occasionGifts.map((gift) => {
                          const isRead = Boolean(gift.opened_at);
                          const isAnimating = openingGiftId === gift.id;
                          const sender = gift.sender_name?.trim();

                          return (
                            <article
                              className={`received-gift-card gift-gallery-card ${
                                isRead ? "is-open" : "is-unopened"
                              } ${theme.className} ${
                                isAnimating ? "is-unwrapping" : ""
                              }`}
                              key={gift.id}
                            >
                              <div className="gift-state-row">
                                <span
                                  className={`gift-state-badge ${
                                    isRead
                                      ? "opened-badge"
                                      : "unopened-badge"
                                  }`}
                                >
                                  <span className="gift-state-dot" />
                                  {isRead ? "Read" : "Unread"}
                                </span>
                              </div>

                              <button
                                className="gift-card-trigger"
                                onClick={() => openGift(gift)}
                                disabled={Boolean(openingGiftId)}
                                aria-label={
                                  isRead
                                    ? "Read this gift again"
                                    : "Open your gift"
                                }
                              >
                                <div className="gift-box-stage">
                                  <div className="gift-box-glow" />

                                  <div className="gift-box-art">
                                    {isAnimating ? (
                                      <WandSparkles size={57} />
                                    ) : (
                                      <span className="gift-theme-emoji">
                                        {theme.emoji}
                                      </span>
                                    )}
                                  </div>

                                  <Sparkles className="box-sparkle box-sparkle-one" />
                                  <Stars className="box-sparkle box-sparkle-two" />

                                  {occasion.occasion_type
                                    .toLowerCase()
                                    .includes("christmas") && (
                                    <span className="christmas-decoration">
                                      ✦ ❄ ✦
                                    </span>
                                  )}
                                </div>

                                <div className="gift-card-closed">
                                  <span className="gift-card-overline">
                                    {isRead
                                      ? "SURPRISE OPENED"
                                      : "A SURPRISE FOR YOU"}
                                  </span>

                                  <h4>{theme.title}</h4>

                                  <p>
                                    {sender
                                      ? `A surprise from ${sender}`
                                      : gift.sender_hint
                                      ? `Someone left you a clue: “${gift.sender_hint}”`
                                      : "A mystery surprise is waiting for you!"}
                                  </p>

                                  <span className="gift-card-action">
                                    {isAnimating
                                      ? "Unwrapping your surprise..."
                                      : isRead
                                      ? "View message again"
                                      : "Tap to open"}

                                    <span>→</span>
                                  </span>
                                </div>
                              </button>

                              <div className="gift-arrival-date">
                                <Clock size={13} />
                                Received{" "}
                                {new Date(
                                  gift.created_at
                                ).toLocaleDateString("en-KE", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <footer className="dashboard-footer">
          <div className="footer-brand">
            <Gift size={19} />
            <strong>Thee Gift</strong>
          </div>

          <p>Made for moments that matter.</p>

          <span>© {new Date().getFullYear()} Thee Gift</span>
        </footer>
      </div>

      {selectedGift && (
        <div
          className="gift-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedGift(null);
            }
          }}
        >
          <section
            className={`gift-modal ${
              getGiftTheme(
                occasions.find(
                  (item) => item.id === selectedGift.occasion_id
                )?.occasion_type || ""
              ).className
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="gift-modal-title"
          >
            <button
              className="gift-modal-close"
              onClick={() => setSelectedGift(null)}
              aria-label="Close gift"
            >
              <X size={21} />
            </button>

            <div className="gift-modal-art">
              <span>
                {
                  getGiftTheme(
                    occasions.find(
                      (item) => item.id === selectedGift.occasion_id
                    )?.occasion_type || ""
                  ).emoji
                }
              </span>

              <Sparkles size={20} />
            </div>

            <span className="gift-modal-eyebrow">
              A SURPRISE JUST FOR YOU
            </span>

            <h2 id="gift-modal-title">You've got a message!</h2>

            <div className="gift-modal-divider">
              <span />
              <Heart size={18} />
              <span />
            </div>

            <p className="gift-modal-message">
              {selectedGift.message}
            </p>

            {selectedGift.sender_hint && (
              <div className="gift-modal-hint">
                <span>
                  <Sparkles size={15} /> A LITTLE CLUE
                </span>

                <p>{selectedGift.sender_hint}</p>
              </div>
            )}

            <div className="gift-modal-sender">
              <span>WITH LOVE FROM</span>

              <strong>
                {selectedGift.sender_name?.trim() || "Someone special"}
              </strong>
            </div>

            <button
              className="gift-modal-done"
              onClick={() => setSelectedGift(null)}
            >
              <Check size={17} />
              Done reading
            </button>
          </section>
        </div>
      )}
    </main>
  );
}