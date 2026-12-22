
import { useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/useAuth";
import { Gift, Loader2, Sparkles, Heart, Star } from "lucide-react";
import "./Auth.css";

export default function Auth() {
  const { user } = useAuth();

  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim(),
              username: username.trim().toLowerCase(),
            },
          },
        });

        if (error) throw error;

        setMessage(
          data.session
            ? "Account created successfully!"
            : "Account created. Please check your email to verify your account."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        setMessage("Welcome back!");
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  if (user) {
    return (
      <div className="auth-container">
        <div className="auth-already-logged">
          <div className="auth-logo-icon">
            <Gift size={27} />
          </div>
          <h2>You're already logged in!</h2>
          <p>Your gifts are waiting for you.</p>
        </div>
      </div>
    );
  }

  return (
    <main className="auth-container">
      <div className="auth-layout">

        {/* VISUAL SIDE */}
        <section className="auth-visual">
          <div className="auth-visual-image" />

          <div className="auth-visual-overlay" />

          <div className="auth-visual-content">
            <div className="auth-logo auth-logo-light">
              <div className="auth-logo-icon">
                <Gift size={25} strokeWidth={2} />
              </div>

              <div className="auth-brand">
                <h1>thee gift<span>.</span></h1>
                <p>MAKE EVERY MOMENT SPECIAL</p>
              </div>
            </div>

            <div className="auth-visual-message">
              <span className="auth-visual-tag">
                <Sparkles size={15} />
                A LITTLE MAGIC GOES A LONG WAY
              </span>

              <h2>
                Every occasion deserves
                <span> a little surprise.</span>
              </h2>

              <p>
                Create thoughtful surprises, share special moments
                and make the people you love feel celebrated.
              </p>

              <div className="auth-visual-features">
                <div>
                  <Heart size={17} />
                  <span>Thoughtful surprises</span>
                </div>

                <div>
                  <Gift size={17} />
                  <span>Memorable moments</span>
                </div>

                <div>
                  <Star size={17} />
                  <span>Made to feel special</span>
                </div>
              </div>
            </div>

            <div className="auth-visual-footer">
              <span>Give a little happiness.</span>
              <span>Receive a lot of love.</span>
            </div>
          </div>

          <div className="auth-floating-decoration decoration-one">
            <Gift size={24} />
          </div>

          <div className="auth-floating-decoration decoration-two">
            <Sparkles size={21} />
          </div>
        </section>

        {/* FORM SIDE */}
        <section className="auth-form-side">
          <div className="auth-card">

            <div className="auth-mobile-logo">
              <div className="auth-logo-icon">
                <Gift size={23} />
              </div>

              <div className="auth-brand">
                <h1>thee gift<span>.</span></h1>
                <p>MAKE EVERY MOMENT SPECIAL</p>
              </div>
            </div>

            <div className="auth-form-heading">
              <span className="auth-eyebrow">
                {mode === "signup" ? "YOUR STORY STARTS HERE" : "WELCOME BACK"}
              </span>

              <h2>
                {mode === "signup"
                  ? "Create your account"
                  : "Welcome back"}
              </h2>

              <p className="auth-subtitle">
                {mode === "signup"
                  ? "Join Thee Gift and start creating moments worth remembering."
                  : "Sign in and discover the surprises waiting for you."}
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              {mode === "signup" && (
                <>
                  <div className="auth-field">
                    <label>Full name</label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      autoComplete="name"
                      required
                    />
                  </div>

                  <div className="auth-field">
                    <label>Username</label>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Choose a username"
                      pattern="[A-Za-z0-9_-]+"
                      title="Use letters, numbers, underscores or hyphens."
                      autoComplete="username"
                      required
                    />
                  </div>
                </>
              )}

              <div className="auth-field">
                <label>Email address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="auth-field">
                <label>Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  minLength={6}
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  required
                />
              </div>

              <button className="auth-submit" disabled={loading}>
                {loading ? (
                  <Loader2 className="spin" size={19} />
                ) : mode === "signup" ? (
                  <>
                    Create account
                    <Sparkles size={17} />
                  </>
                ) : (
                  "Log in"
                )}
              </button>
            </form>

            {message && (
              <p className="auth-message">{message}</p>
            )}

            <div className="auth-switch">
              <span>
                {mode === "signup"
                  ? "Already have an account?"
                  : "Don't have an account?"}
              </span>

              <button
                type="button"
                onClick={() => {
                  setMode(mode === "signup" ? "login" : "signup");
                  setMessage("");
                }}
              >
                {mode === "signup" ? "Log in" : "Sign up"}
              </button>
            </div>

            <p className="auth-legal">
              Made for moments that matter <span>♥</span>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
