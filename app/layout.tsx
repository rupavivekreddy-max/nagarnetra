import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import NavbarWrapper from "@/components/NavbarWrapper";

// Fonts are bundled locally (works offline at the hackathon venue)
const geistSans = GeistSans;
const geistMono = GeistMono;

export const metadata: Metadata = {
  title: "NagarNetra | Crowdsourced Civic Issue Reporting & Resolution",
  description:
    "Next-generation civic issue reporting, automated AI classification, real-time geo-tracking, and municipal Power BI analytics.",
  keywords: [
    "civic issue",
    "citizen reporting",
    "municipal management",
    "power bi civic analytics",
    "ai issue detection",
    "smart governance",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('civic_theme');
                  var theme = saved === 'light' || saved === 'dark' ? saved : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
                  document.documentElement.classList.add(theme);
                  document.documentElement.setAttribute('data-theme', theme);
                  document.documentElement.style.colorScheme = theme;
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col transition-colors duration-200">
        <ThemeProvider>
          <AuthProvider>
            <NavbarWrapper />
            <div className="flex-1 flex flex-col">{children}</div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}