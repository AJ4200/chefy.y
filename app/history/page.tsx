"use client"

import { useState } from "react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { CookieConsent } from "@/components/cookie-consent"
import { ChatHistoryPanel } from "@/components/chat-history-panel"
import { ChatInterface } from "@/components/chat-interface"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import type { ChatHistory } from "@/lib/types"
import { getSavedRecipes } from "@/lib/storage"

export default function HistoryPage() {
  const [selectedHistory, setSelectedHistory] = useState<ChatHistory | null>(null)
  const [isChatOpen, setIsChatOpen] = useState(false)

  const openHistoryChat = (history: ChatHistory) => {
    setSelectedHistory(history)
    setIsChatOpen(true)
  }

  return (
    <div className="app-shell min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 px-4 pb-10 pt-6">
        <div className="container mx-auto max-w-5xl space-y-6">
          <h1 className="text-4xl font-black text-foreground">Continue the conversation.</h1>
          <p className="-mt-3 text-muted-foreground">Search past cooking questions and pick up exactly where you left off.</p>
          <ChatHistoryPanel onSelectHistory={openHistoryChat} />
        </div>
      </main>

      <Sheet open={isChatOpen} onOpenChange={setIsChatOpen}>
        <SheetContent side="bottom" className="glass-panel-strong max-h-[90vh] overflow-y-auto rounded-t-3xl">
          <SheetHeader className="text-left">
            <SheetTitle className="text-2xl text-foreground">Cooking Assistant</SheetTitle>
            <SheetDescription className="text-foreground/70">
              Review your previous conversation or continue where you left off.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6">
            <ChatInterface
              key={selectedHistory?.id ?? "new-chat"}
              recipe={selectedHistory?.recipeId ? getSavedRecipes().find((recipe) => recipe.id === selectedHistory.recipeId) || null : null}
              onClose={() => setIsChatOpen(false)}
              existingHistory={selectedHistory}
            />
          </div>
        </SheetContent>
      </Sheet>

      <Footer />
      <CookieConsent />
    </div>
  )
}
