import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-body" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-head" });

export const metadata: Metadata = {
  title: "AfinaCV: afina o teu CV para cada vaga",
  description: "Carrega o teu CV e uma oferta de emprego para obteres uma pontuação de compatibilidade, as lacunas e dicas para afinar o CV. PT-PT e EN.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT" className={`${inter.variable} ${grotesk.variable}`}>
      <body>{children}</body>
    </html>
  );
}
