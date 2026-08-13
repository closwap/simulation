/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#05080C",
        panel: "#0A1017",
        raised: "#0E1620",
        line: "#1B2733",
        chalk: "#DCE6EF",
        muted: "#7C8FA3",
        dim: "#4A5E71",
        // the thermal scale: every reading is coloured by how far it sits
        // from homeostasis, from cold blue through clinical teal to alarm red
        cold: "#5B8DEF",
        vital: "#57C9C0",
        warn: "#F0A13C",
        alert: "#FF5A5F",
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
        cond: ['"IBM Plex Sans Condensed"', '"IBM Plex Sans"', "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      transitionTimingFunction: {
        instrument: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};
