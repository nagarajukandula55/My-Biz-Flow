import localFont from "next/font/local";

// Fonts are bundled to keep production builds independent of external font services.
export const mbfDisplay = localFont({
  src: [
    { path: "../fonts/archivo-700.woff2", weight: "700", style: "normal" },
    { path: "../fonts/archivo-800.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-display", display: "swap",
});
export const mbfSans = localFont({
  src: [
    { path: "../fonts/ibm-plex-sans-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/ibm-plex-sans-600.woff2", weight: "600", style: "normal" },
    { path: "../fonts/ibm-plex-sans-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-sans", display: "swap",
});
export const mbfMono = localFont({
  src: [
    { path: "../fonts/ibm-plex-mono-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/ibm-plex-mono-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-mono", display: "swap",
});
