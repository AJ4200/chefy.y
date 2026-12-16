"use client"

import Image from "next/image"
import Link from "next/link"
import { ExternalLink, Github, Heart, Smartphone, Zap } from "lucide-react"

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="mt-auto overflow-hidden rounded-t-3xl border-t border-purple-950/10 bg-white/75 shadow-[0_-10px_35px_rgba(88,28,135,0.08)] backdrop-blur-xl dark:border-purple-300/15 dark:bg-purple-950/25">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid gap-9 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Link href="/" className="mb-4 flex items-center gap-2.5">
              <Image src="/chefy-logo.png" alt="" width={40} height={40} className="h-10 w-10 rounded-xl object-cover" />
              <span className="text-2xl font-black">Chefy<span className="text-pink-500">.Y</span></span>
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-foreground/65">
              A kitchen companion for turning what you have into practical recipes, focused cooking sessions, and calmer meal plans.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/5 px-3 py-1.5 text-xs font-semibold text-purple-700 dark:text-pink-200">
              <Smartphone className="h-3.5 w-3.5" />
              Designed for web and Android
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-foreground/75">Cook & plan</h2>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-3 text-sm md:grid-cols-1">
              <li><Link href="/recipes" className="footer-link">Create recipes</Link></li>
              <li><Link href="/planner" className="footer-link">Weekly planner</Link></li>
              <li><Link href="/saved" className="footer-link">My cookbook</Link></li>
              <li><Link href="/history" className="footer-link">Cooking chats</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-foreground/75">Your data & Chefy.Y</h2>
            <ul className="space-y-3 text-sm">
              <li><Link href="/privacy" className="footer-link">Privacy & local data</Link></li>
              <li><Link href="/terms" className="footer-link">Terms of use</Link></li>
              <li>
                <a href="https://github.com/aj4200/chefy.y" target="_blank" rel="noreferrer" className="footer-link inline-flex items-center gap-1.5">
                  <Github className="h-4 w-4" /> Project source <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-9 flex flex-col items-start justify-between gap-4 border-t border-purple-950/10 pt-6 text-sm text-foreground/55 dark:border-purple-300/15 md:flex-row md:items-center">
          <p>&copy; {currentYear} Chefy.Y. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5">
              Made with <Heart className="h-4 w-4 fill-pink-500 text-pink-500" /> by{" "}
              <a href="https://github.com/aj4200" target="_blank" rel="noreferrer" className="font-semibold text-foreground hover:underline">
                AJ4200
              </a>
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200">
              <Zap className="h-3 w-3" />
              AI by Groq · Images by Cloudflare
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
