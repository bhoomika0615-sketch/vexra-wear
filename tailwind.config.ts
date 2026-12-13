import type { Config } from "tailwindcss";
const config: Config = {
  content:["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme:{
    extend:{
      colors:{
        background:"var(--background)",
        foreground:"var(--text)",
        card:"var(--paper)",
        "card-foreground":"var(--text)",
        muted:"var(--primary)",
        "muted-foreground":"var(--muted)",
        border:"var(--line)",
        ring:"var(--accent)"
      }
    }
  },
  plugins:[]
};
export default config;