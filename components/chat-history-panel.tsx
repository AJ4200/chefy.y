"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Input } from "@/components/ui/input"
import { History, Trash2, MessageCircle, X, ChefHat, Search } from "lucide-react"
import { getChatHistories, deleteChatHistory, clearAllChatHistories } from "@/lib/storage"
import type { ChatHistory } from "@/lib/types"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

function getHistoryPreview(history: ChatHistory) {
  const messages = [...history.messages].reverse()
  const toPreview = (content: string) =>
    content
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[#>*_`~-]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  const assistantPreview = messages
    .filter((message) => message.role === "assistant" && message.content.trim())
    .map((message) => toPreview(message.content))
    .find(Boolean)

  return (
    assistantPreview ||
    messages.map((message) => toPreview(message.content)).find(Boolean) ||
    "No messages yet"
  )
}

interface ChatHistoryPanelProps {
  onSelectHistory: (history: ChatHistory) => void
  onClose?: () => void
}

export function ChatHistoryPanel({ onSelectHistory, onClose }: ChatHistoryPanelProps) {
  const [histories, setHistories] = useState<ChatHistory[]>([])
  const [query, setQuery] = useState("")

  useEffect(() => {
    setHistories(getChatHistories().reverse()) // Most recent first
  }, [])

  const handleDelete = (id: string) => {
    deleteChatHistory(id)
    setHistories(histories.filter((h) => h.id !== id))
  }

  const handleClearAll = () => {
    clearAllChatHistories()
    setHistories([])
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const visibleHistories = histories.filter((history) =>
    `${history.title} ${history.recipeName || ""} ${getHistoryPreview(history)}`.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <Card className="glass-panel h-[600px] flex flex-col">
      <CardHeader className="pb-3 border-b border-black/10 dark:border-white/20">
        <div className="flex items-center justify-between">
          <CardTitle className="text-foreground flex items-center gap-2">
            <History className="w-5 h-5" />
            Chat History
          </CardTitle>
          <div className="flex items-center gap-2">
            {histories.length > 0 && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-red-300 hover:text-red-200 hover:bg-red-500/20">
                    <Trash2 className="w-4 h-4 mr-1" />
                    Clear All
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="backdrop-blur-xl bg-white/95 dark:bg-slate-950/95 border-black/10 dark:border-white/20">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-foreground">Clear All Chat History?</AlertDialogTitle>
                    <AlertDialogDescription className="text-foreground/70">
                      This will permanently delete all your saved chat conversations. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="border-black/10 dark:border-white/30 text-foreground hover:bg-black/5 dark:hover:bg-white/10">
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction onClick={handleClearAll} className="bg-red-500 hover:bg-red-600 text-white">
                      Delete All
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {onClose && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="text-foreground hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-hidden">
        <div className="border-b border-black/10 p-3 dark:border-white/20">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search conversations" aria-label="Search chat history" className="pl-9" />
          </div>
        </div>
        <ScrollArea className="h-full">
          <div className="p-4 space-y-3">
            {visibleHistories.length === 0 ? (
              <div className="text-center py-12">
                <MessageCircle className="w-12 h-12 mx-auto text-foreground/30 mb-3" />
                <p className="text-foreground/50">{histories.length ? "No conversations match" : "No chat history yet"}</p>
                <p className="text-foreground/40 text-sm mt-1">{histories.length ? "Try a different search." : "Start a conversation with the cooking assistant"}</p>
              </div>
            ) : (
              visibleHistories.map((history) => (
                <div
                  key={history.id}
                  className="group p-4 rounded-lg glass-surface hover:bg-black/10 dark:hover:bg-white/20 transition-all cursor-pointer"
                  onClick={() => onSelectHistory(history)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <ChefHat className="w-4 h-4 text-pink-400 flex-shrink-0" />
                        <span className="text-foreground font-medium truncate">
                          {history.title}
                        </span>
                      </div>
                      <p className="text-foreground/60 text-sm line-clamp-2">{getHistoryPreview(history)}</p>
                      <p className="text-foreground/40 text-xs mt-2">
                        {formatDate(history.updatedAt)} - {history.messages.length} messages
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 text-red-300 hover:text-red-200 hover:bg-red-500/20 flex-shrink-0"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(history.id)
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
