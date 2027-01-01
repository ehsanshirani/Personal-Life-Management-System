import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import messages from "@plms/shared/messages";
import { DARK, LIGHT } from "@/shared/theme-colors";
import "./globals.css";

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
  title: { default: messages.app.name, template: `%s | ${messages.app.name}` },
  description: messages.app.description,
};

/** The browser bar and the title bar of the installed app match the header. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: LIGHT.surface },
    { media: "(prefers-color-scheme: dark)", color: DARK.surface },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
