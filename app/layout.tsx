import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/ui/Feedback";

// Brand guide: Inter everywhere, Playfair Display only on promotional panels.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", weight: ["400", "500", "600"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Gulsera Dashboard", template: "%s | Gulsera Dashboard" },
  description: "Manage orders, products, payouts and your marketplace on Gulsera.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#790D36", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="font-sans antialiased">
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
