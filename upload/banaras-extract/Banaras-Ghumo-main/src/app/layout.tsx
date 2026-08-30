import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";

const geistSans = Geist({
 variable: "--font-geist-sans",
 subsets: ["latin"],
});

const geistMono = Geist_Mono({
 variable: "--font-geist-mono",
 subsets: ["latin"],
});

export const metadata: Metadata = {
 title: "Banaras Ghumo - Team Dashboard",
 description: "Team project management and collaboration dashboard",
 icons: {
 icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🚀</text></svg>",
 },
};

export const viewport: Viewport = {
 width: "device-width",
 initialScale: 1,
 maximumScale: 1,
};

export default function RootLayout({
 children,
}: Readonly<{
 children: React.ReactNode;
}>) {
 return (
 <html lang="en" suppressHydrationWarning>
 <body
 className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
 >
 <ThemeProvider
 attribute="class"
 defaultTheme="light"
 enableSystem
 disableTransitionOnChange
 >
 {children}
 </ThemeProvider>
 </body>
 </html>
 );
}
