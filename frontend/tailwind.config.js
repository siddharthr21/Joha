/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: {
          dark: "#030014",
          light: "#f8fafc"
        },
        card: {
          dark: "rgba(255, 255, 255, 0.03)",
          light: "rgba(255, 255, 255, 0.7)"
        },
        border: {
          dark: "rgba(255, 255, 255, 0.08)",
          light: "rgba(0, 0, 0, 0.08)"
        },
        accent: {
          primary: "#6366f1",    // Indigo
          secondary: "#ec4899",  // Pink/Fuchsia
          success: "#10b981",    // Emerald green
          warning: "#f59e0b",    // Amber
          danger: "#ef4444"      // Rose red
        }
      },
      backdropBlur: {
        xs: "2px",
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(99, 102, 241, 0.2)' },
          '100%': { boxShadow: '0 0 20px rgba(99, 102, 241, 0.6)' },
        }
      }
    },
  },
  plugins: [],
}
