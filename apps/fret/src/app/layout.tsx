import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { basepathShimSource } from "@music-apps/shared";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Fret Sprint",
  description: "Name any note on the neck in under a second",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Fret Sprint",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark')}catch{}`,
          }}
        />
        {/* Rewrite root-absolute /api/* URLs to include the Next basePath, so the
            app works behind the music-apps proxy at /fret. */}
        <script dangerouslySetInnerHTML={{ __html: basepathShimSource("/fret") }} />
      </head>
      {/* system-ui after Geist: Geist has no ♭, and without it the browser picks a full-width one from a CJK font ("D ♭") */}
      <body className="min-h-full flex flex-col bg-background text-foreground font-[family-name:var(--font-geist-sans),system-ui,sans-serif]">
        {children}
      </body>
    </html>
  );
}
