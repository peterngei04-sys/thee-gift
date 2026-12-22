
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Gift as GiftIcon,
  Heart,
  Loader2,
  Send,
  Sparkles,
  PartyPopper,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./Gift.css";

type GiftPageDetails = {
  occasion_type: string;
  opening_date: string;
};

export default function Gift() {
  const { token } = useParams();

  const [occasion, setOccasion] = useState<GiftPageDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [senderName, setSenderName] = useState("");
  const [senderHint, setSenderHint] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadGiftPage() {
      if (!token) {
        setError("This gifting link is invalid.");
        setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase.rpc(
        "get_gift_page",
        { p_token: token }
      );

      if (!active) return;

      if (fetchError || !data || data.length === 0) {
        setError("This gifting link is invalid or no longer active.");
      } else {
        setOccasion(data[0] as GiftPageDetails);
      }

      setLoading(false);
    }

    void loadGiftPage();

    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token || !message.trim()) {
      setError("Your little surprise needs a message!");
      return;
    }

    setSending(true);
    setError("");

    const { error: submitError } = await supabase.rpc("submit_gift", {
      p_token: token,
      p_message: message.trim(),
      p_sender_name: senderName.trim() || null,
      p_sender_hint: senderHint.trim() || null,
    });

    setSending(false);

    if (submitError) {
      setError(submitError.message || "Something went wrong. Please try again.");
      return;
    }

    setSuccess(true);
    setSenderName("");
    setSenderHint("");
    setMessage("");
  }

  const occasionName = occasion?.occasion_type || "";
  const theme = occasionName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  if (loading) {
    return (
      <main className="gift-loading">
        <div className="gift-loading-icon">
          <GiftIcon size={38} />
        </div>
        <h2>Something exciting is loading...</h2>
        <p>We are preparing a little surprise.</p>
      </main>
    );
  }

  if (!occasion) {
    return (
      <main className="gift-error-page">
        <GiftIcon size={45} />
        <h1>Oops! This surprise is hiding.</h1>
        <p>{error || "We couldn't find this gifting page."}</p>
      </main>
    );
  }

  return (
    <main className={`gift-page theme-${theme}`}>
      <div className="gift-orb gift-orb-one" />
      <div className="gift-orb gift-orb-two" />
      <div className="gift-orb gift-orb-three" />

      <div className="gift-floating gift-float-one">✦</div>
      <div className="gift-floating gift-float-two">♥</div>
      <div className="gift-floating gift-float-three">✧</div>
      <div className="gift-floating gift-float-four">✦</div>
      <div className="gift-floating gift-float-five">❀</div>

      <section className="gift-card">
        <div className="gift-brand">
          <span className="gift-brand-icon">
            <GiftIcon size={20} />
          </span>
          <span>thee gift</span>
        </div>

        {!success ? (
          <>
            <div className="gift-heading">
              <div className="gift-main-decoration">
                <Sparkles size={23} />
                <span>
                  {theme.includes("christmas")
                    ? "A little Christmas magic"
                    : theme.includes("valentine")
                    ? "A little love is in the air"
                    : theme.includes("birthday")
                    ? "Let the celebrations begin"
                    : "Something special is happening"}
                </span>
                <Sparkles size={23} />
              </div>

              <p className="gift-eyebrow">PSST... YOU'RE INVITED!</p>

              <h1>{occasionName}</h1>

              <p className="gift-subtitle">
                Someone has a special day coming up...
                <br />
                And you get to make it unforgettable!
              </p>

              <div className="gift-date">
                <Sparkles size={15} />
                {new Date(`${occasion.opening_date}T00:00:00`).toLocaleDateString(
                  undefined,
                  { day: "numeric", month: "long", year: "numeric" }
                )}
              </div>
            </div>

            <div className="gift-form">
              <div className="gift-form-heading">
                <div>
                  <h2>Let's make them smile!</h2>
                  <p>Your surprise starts right here.</p>
                </div>
                <div className="gift-form-icon">
                  <Heart size={25} />
                </div>
              </div>

              <form onSubmit={handleSubmit}>
                <label htmlFor="senderName">Who's sending the magic? YOUR CHOICE WANNA GIVE THE A NAME OR LEAVE IT BLANK BUT ADD A HINT TO GET THEM GUESSING 😉 </label>
                <input
                  id="senderName"
                  type="text"
                  placeholder="Your name goes here ✨ or not if its a mystery"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  maxLength={100}
                />

                <label htmlFor="senderHint">Didn't put your name Want to leave a little help to solve the mystery?</label>
                <input
                  id="senderHint"
                  type="text"
                  placeholder="A tiny clue... let them guess! 😉"
                  value={senderHint}
                  onChange={(e) => setSenderHint(e.target.value)}
                  maxLength={150}
                />

                <label htmlFor="giftMessage">What's your little surprise?</label>
                <textarea
                  id="giftMessage"
                  placeholder="A sweet message, a funny memory, a heartfelt wish... make it count! 💌"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={2000}
                  required
                  rows={5}
                />

                <div className="gift-message-count">
                  {message.length}/2000
                </div>

                {error && <p className="gift-error">{error}</p>}

                <button
                  className="gift-submit"
                  type="submit"
                  disabled={sending}
                >
                  {sending ? (
                    <>
                      <Loader2 className="gift-spinner" size={19} />
                      Sending the magic...
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      Send the surprise!
                      <Sparkles size={17} />
                    </>
                  )}
                </button>
              </form>
            </div>

            <p className="gift-footer">
              A little mystery. A lot of happiness. <strong>thee gift</strong>
            </p>
          </>
        ) : (
          <div className="gift-success">
            <div className="gift-success-icon">
              <PartyPopper size={48} />
            </div>

            <p className="gift-eyebrow">MISSION ACCOMPLISHED!</p>
            <h1>Surprise sent! 🎉</h1>
            <p>
              Your little surprise is safely on its way.
              Now the fun part... waiting for them to discover it!
            </p>

            <div className="gift-success-note">
              <Heart size={18} />
              The best surprises are worth waiting for.
            </div>

            <button
              className="gift-submit"
              onClick={() => setSuccess(false)}
            >
              <GiftIcon size={18} />
              Send another gift
            </button>

            <Link to="/login" className="gift-dashboard-link">
              Get your gifts <Sparkles size={16} />
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
