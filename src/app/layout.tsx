import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, Rajdhani } from "next/font/google";
import { AdminNavControls } from "@/components/AdminNavControls";
import { PersistentHeader } from "@/components/PersistentHeader";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const rajdhani = Rajdhani({
  variable: "--font-rajdhani",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Klasemenku",
    template: "%s · Klasemenku",
  },
  description: "Rekap turnamen PES rumahan: klasemen grup, hasil match, dan rekap bulanan.",
};

export const viewport: Viewport = {
  themeColor: "#080C14",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} ${rajdhani.variable} h-full antialiased`}>
      <body className="min-h-full">
        <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4">
          <Suspense fallback={null}>
            <PersistentHeader
              authSlot={
                <Suspense
                  fallback={
                    <div className="size-10 animate-pulse rounded-xl border border-border bg-surface" />
                  }
                >
                  <AdminNavControls />
                </Suspense>
              }
            />
          </Suspense>
          {children}
        </div>
      </body>
    </html>
  );
}
