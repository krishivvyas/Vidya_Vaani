import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VidyaVaani - Vernacular Voice Viva Coach",
  description:
    "VidyaVaani is a voice-first viva coach that lets regional-medium engineering, polytechnic and ITI students practise oral exams in Gujarati, Hindi, Marathi or Tamil mixed with English.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f97316" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <a href="#main-content" className="skip-link rounded bg-ink px-4 py-2 text-white">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
