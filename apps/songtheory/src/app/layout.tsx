import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { basepathShimSource } from "@music-apps/shared";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Song Theory",
  description: "Guitar parts explained: the harmony, intervals and theory behind the songs you play",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Song Theory" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark')}catch{}`,
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: basepathShimSource("/songtheory") }} />
      </head>
      <body className="min-h-svh flex flex-col bg-background text-foreground font-[family-name:var(--font-geist-sans)]">
        {children}
      </body>
    </html>
  );
}
