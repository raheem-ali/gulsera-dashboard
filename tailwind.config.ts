import type { Config } from "tailwindcss";

// Gulsera Brand & Colour Guide (Dec 2026). Same tokens as the storefront, plus
// dashboard-only neutrals and semantic colours.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        gs: {
          burgundy: "#790D36", // logo, brand panels, top strip only (about 2%)
          pink: "#D81B60", // actions, offers, active states
          pinkHover: "#C2185B",
          pinkSoft: "#F06292", // gradient partner for pink
          rose: "#F48FB1", // chart secondary tint
          ink: "#111111",
          muted: "#666666",
          faint: "#9A9A9A",
          ivory: "#F5F5F5",
          canvas: "#F6F3F4", // dashboard page background (ivory with a warm tilt)
          border: "#E5E5E5",
          line: "#EEE9EB",
          blush: "#FCE4EC",
          blushDeep: "#F8C9D9",
          green: "#15803D",
          greenSoft: "#E3F4E8",
          amber: "#B45309",
          amberSoft: "#FDF1DC",
          red: "#C62828",
          redSoft: "#FBE6E6",
          sky: "#2563A8",
          skySoft: "#E4EEF9",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        promo: ["var(--font-playfair)", "'Playfair Display'", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(17,17,17,.04), 0 8px 24px -12px rgba(121,13,54,.10)",
        lift: "0 2px 4px rgba(17,17,17,.04), 0 18px 40px -16px rgba(121,13,54,.22)",
        glow: "0 8px 24px -6px rgba(216,27,96,.45)",
        pop: "0 24px 60px -12px rgba(17,17,17,.28)",
      },
      keyframes: {
        fadeUp: { from: { opacity: "0", transform: "translateY(14px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        scaleIn: { from: { opacity: "0", transform: "scale(.96)" }, to: { opacity: "1", transform: "scale(1)" } },
        shimmer: { "0%": { backgroundPosition: "-400px 0" }, "100%": { backgroundPosition: "400px 0" } },
        draw: { from: { strokeDashoffset: "1" }, to: { strokeDashoffset: "0" } },
        growY: { from: { transform: "scaleY(0)" }, to: { transform: "scaleY(1)" } },
        growX: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
        floaty: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        ping2: { "0%": { transform: "scale(1)", opacity: ".6" }, "100%": { transform: "scale(2.2)", opacity: "0" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        sheen: { from: { transform: "translateX(-120%)" }, to: { transform: "translateX(220%)" } },
      },
      animation: {
        "fade-up": "fadeUp .6s cubic-bezier(.16,1,.3,1) both",
        "fade-in": "fadeIn .4s ease both",
        "scale-in": "scaleIn .25s cubic-bezier(.16,1,.3,1) both",
        shimmer: "shimmer 1.4s linear infinite",
        draw: "draw 1.4s cubic-bezier(.65,0,.25,1) both",
        "grow-y": "growY .8s cubic-bezier(.16,1,.3,1) both",
        "grow-x": "growX .9s cubic-bezier(.16,1,.3,1) both",
        floaty: "floaty 6s ease-in-out infinite",
        ping2: "ping2 1.8s cubic-bezier(0,0,.2,1) infinite",
        sheen: "sheen 2.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
