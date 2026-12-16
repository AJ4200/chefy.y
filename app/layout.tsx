import type React from "react"
import type { Metadata, Viewport } from "next"
import { Bree_Serif, Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { GlobalChatFab } from "@/components/global-chat-fab"

const inter = Inter({ subsets: ["latin"] })
const cookingFont = Bree_Serif({ subsets: ["latin"], weight: "400", variable: "--font-cooking" })

export const metadata: Metadata = {
  title: "Chefy.Y - Cook with what you have",
  description:
    "Turn ingredients already in your kitchen into practical recipes, cook step by step, save favorites, and plan a smarter week with Chefy.Y.",
  keywords: ["recipe generator", "AI cooking", "meal planning", "ingredient substitution", "cooking assistant"],
  authors: [{ name: "Chefy.Y" }],
  creator: "Chefy.Y",
  publisher: "Chefy.Y",
  icons: {
    icon: "/chefy-logo.png",
    shortcut: "/chefy-logo.png",
    apple: "/chefy-logo.png",
  },
  openGraph: {
    title: "Chefy.Y - Cook with what you have",
    description: "Practical recipes shaped around your kitchen, your constraints, and your time.",
    type: "website",
    locale: "en_US",
    siteName: "Chefy.Y",
  },
  twitter: {
    card: "summary_large_image",
    title: "Chefy.Y - AI Recipe Generator",
    description: "Transform your ingredients into delicious recipes with AI-powered culinary magic",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  themeColor: "#a855f7",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} ${cookingFont.variable}`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <GlobalChatFab />
        </ThemeProvider>
      </body>
    </html>
  )
}
