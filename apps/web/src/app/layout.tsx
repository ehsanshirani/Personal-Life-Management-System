import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import messages from "@plms/shared/messages";
import "./globals.css";

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
  title: { default: messages.app.name, template: `%s | ${messages.app.name}` },
  description: messages.app.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
