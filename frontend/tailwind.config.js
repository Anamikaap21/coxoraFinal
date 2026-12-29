/** @type {import('tailwindcss').Config} */

export default {
  content: {
    relative: true,
    files: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  },

  theme: {
    extend: {
      colors: {
        gold: {
          DEFAULT: "#B68A42",
          light: "#DCC18B",
          dark: "#795426",
          soft: "#F0E8DC",
        },

        bronze: "#795426",
        champagne: "#DCC18B",
        beige: "#F0E8DC",
        ivory: "#FAF7F0",

        charcoal: {
          DEFAULT: "#292520",
          soft: "#3E3831",
          muted: "#81766A",
        },

        muted: "#81766A",
        mutedbrown: "#81766A",
      },

      fontFamily: {
        serif: [
          '"Cormorant Garamond"',
          '"Playfair Display"',
          "Georgia",
          "serif",
        ],
        sans: ["Manrope", "Inter", "system-ui", "sans-serif"],
      },

      boxShadow: {
        luxury: "0 18px 45px -18px rgba(41, 37, 32, 0.14)",
        gold: "0 10px 26px -10px rgba(182, 138, 66, 0.45)",
        soft: "0 8px 28px -12px rgba(41, 37, 32, 0.08)",
      },
    },
  },

  plugins: [],
};
