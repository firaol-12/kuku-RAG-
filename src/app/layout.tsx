import type { Metadata, Viewport } from "next";
import { Fredoka, Inter, Noto_Sans_Ethiopic } from "next/font/google";
import { InstallPrompt } from "@/components/install-prompt";
import { sidebarInitScript } from "@/lib/sidebar-init";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

// Rounded display face for the "kuku" wordmark
const brand = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["500", "600"],
});

const ethiopic = Noto_Sans_Ethiopic({
  variable: "--font-ethiopic",
  subsets: ["ethiopic"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Kuku · Ask your documents anything",
  description:
    "Upload a document and ask questions in Afaan Oromoo, Amharic, Tigrinya or English. Get answers with the source passages shown.",
  applicationName: "Kuku",
  // Lets iOS open the home-screen app full screen, like the manifest's "standalone" does elsewhere.
  appleWebApp: { capable: true, title: "Kuku", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#05060d" },
    { media: "(prefers-color-scheme: light)", color: "#f5f6fb" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${ethiopic.variable} ${brand.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript + sidebarInitScript }} />
        {/* Thinking animation: fetch early so it appears instantly on the first question */}
        <link rel="preload" as="image" href="/brand/chicken-thinking.webp" type="image/webp" />
      </head>
      <body className="h-full font-sans">
        {children}
        <InstallPrompt />
      </body>
    </html>
  );
}
