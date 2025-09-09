import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { TripProvider } from "@/contexts/TripContext";
import { BookingProvider } from "@/contexts/BookingContext";
import { ConfigProvider } from "antd";
import trTR from "antd/locale/tr_TR";

// Geist yok → Inter kullanıyoruz
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Otobüs Satış Uygulaması",
  description: "Otobüs bileti satış ve rezervasyon uygulaması",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className={`${inter.variable} antialiased`}>
        <ConfigProvider locale={trTR}>
          <AuthProvider>
            <TripProvider>
              <BookingProvider>
                {children}
              </BookingProvider>
            </TripProvider>
          </AuthProvider>
        </ConfigProvider>
      </body>
    </html>
  );
}
