import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "H-Pass — Your passwords, under your control", description: "A private password vault encrypted in your browser." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
