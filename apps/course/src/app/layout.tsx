import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { basepathShimSource } from "@music-apps/shared";
import "./globals.css";
import { getLang } from "@/i18n/lang";
import { LangProvider } from "@/i18n/LangProvider";
import { contentFor } from "@/content";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Course",
  description: "Twelve weeks of guitar theory and ear training, one module a day",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Course",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark')}catch{}`,
          }}
        />
        {/* Rewrite root-absolute /api/* URLs to include the Next basePath, so the
            app works behind the music-apps proxy at /course. */}
        <script dangerouslySetInnerHTML={{ __html: basepathShimSource("/course") }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-[family-name:var(--font-geist-sans)]">
        <LangProvider lang={lang} weekTitles={contentFor(lang).weeks.map((w) => w.title)}>{children}</LangProvider>
      </body>
    </html>
  );
}
