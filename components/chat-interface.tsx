"use client"

import { useEffect, useRef, useState } from "react"
import { nanoid } from "nanoid"
import { ChatMessage, type ChatMessage as ChatMessageType } from "./message"
import { ChatInput } from "./chat-input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Camera, ChefHat, Loader2, RotateCcw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { saveChatHistory } from "@/lib/storage"
import type { Recipe, ChatHistory } from "@/lib/types"
import { ImageUpload } from "@/components/image-upload"

interface ChatInterfaceProps {
  recipe: Recipe | null
  currentStep?: number
  onClose: () => void
  existingHistory?: ChatHistory | null
}

export function ChatInterface({ recipe, currentStep, onClose, existingHistory }: ChatInterfaceProps) {
  const [historyId] = useState(() => existingHistory?.id || nanoid())
  const [messages, setMessages] = useState<ChatMessageType[]>(() => {
    if (existingHistory?.messages) {
      return existingHistory.messages
    }
    return [
      {
        id: nanoid(),
        role: "assistant",
        content: recipe
          ? `Hi there! I'm your cooking assistant for "${recipe.name}". What questions do you have about this recipe?`
          : "Hi there! I'm your cooking assistant. What cooking questions can I help you with today?",
      },
    ]
  })
  const [chatTitle, setChatTitle] = useState(() => existingHistory?.title || recipe?.name || "")
  const [isLoading, setIsLoading] = useState(false)
  const [showImageUpload, setShowImageUpload] = useState(false)
  const [chatError, setChatError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const titleRequestedRef = useRef(false)
  const requestRef = useRef<AbortController | null>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  useEffect(() => {
    if (messages.length > 1) {
      const history: ChatHistory = {
        id: historyId,
        recipeId: recipe?.id,
        recipeName: recipe?.name,
        title: chatTitle,
        messages,
        createdAt: existingHistory?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      saveChatHistory(history)
    }
  }, [messages, historyId, recipe, existingHistory?.createdAt, chatTitle])

  useEffect(() => {
    if (chatTitle || messages.length <= 1 || isLoading || titleRequestedRef.current) return

    titleRequestedRef.current = true
    const controller = new AbortController()

    async function generateChatTitle() {
      try {
        const response = await fetch("/api/chat-title", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: messages.map(({ role, content }) => ({ role, content })),
            recipeContext: recipe,
            currentStep,
          }),
          signal: controller.signal,
        })

        if (!response.ok) {
          titleRequestedRef.current = false
          return
        }

        const data = await response.json()
        if (typeof data?.title === "string" && data.title.trim()) {
          setChatTitle(data.title.trim())
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          titleRequestedRef.current = false
          console.error("Error generating chat title:", error)
        }
      }
    }

    generateChatTitle()

    return () => controller.abort()
  }, [chatTitle, currentStep, isLoading, messages.length, recipe])

  const handleSendMessage = async (content: string, imageUrl?: string) => {
    const userMessage: ChatMessageType = {
      id: nanoid(),
      role: "user",
      content,
      imageUrl,
      timestamp: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userMessage])
    setIsLoading(true)
    setChatError(null)
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller

    try {
      const apiMessages = messages.concat(userMessage).map(({ role, content }) => ({ role, content }))

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          recipeContext: recipe,
          currentStep,
        }),
        signal: controller.signal,
      })

      if (!response.ok) throw new Error("Failed to send message")

      const reader = response.body?.getReader()
      if (!reader) throw new Error("No response body")

      const assistantMessageId = nanoid()
      setMessages((prev) => [
        ...prev,
        { id: assistantMessageId, role: "assistant", content: "", timestamp: new Date().toISOString() },
      ])

      const decoder = new TextDecoder()
      let assistantMessage = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        assistantMessage += chunk

        setMessages((prev) =>
          prev.map((msg) => (msg.id === assistantMessageId ? { ...msg, content: assistantMessage } : msg)),
        )
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      console.error("Error sending message:", error)
      setChatError("Chefy lost the connection. Your message is still here, so you can retry.")
    } finally {
      if (requestRef.current === controller) {
        setIsLoading(false)
        requestRef.current = null
      }
    }
  }

  const handleImageQuestion = (imageUrl: string, question: string) => {
    handleSendMessage(`[Image uploaded] ${question}`, imageUrl)
  }

  if (showImageUpload) {
    return <ImageUpload onClose={() => setShowImageUpload(false)} onSendWithImage={handleImageQuestion} />
  }

  return (
    <Card className="glass-panel flex flex-col h-[600px]">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-center">
          <CardTitle className="text-foreground flex items-center gap-2">
            <ChefHat className="h-5 w-5" />
            Cooking Assistant
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowImageUpload(true)}
              className="text-foreground hover:bg-black/5 dark:hover:bg-white/10"
              title="Upload food image"
            >
              <Camera className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close cooking assistant"
              className="text-foreground hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <Separator className="bg-black/10 dark:bg-white/20" />
      <CardContent className="flex-1 overflow-y-auto p-4 flex flex-col">
        <div className="flex-1 overflow-y-auto space-y-2 pr-2">
          {recipe && messages.length === 1 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {["What can I prep first?", "How do I know it is cooked?", "Can this be made faster?"].map((prompt) => (
                <button key={prompt} onClick={() => handleSendMessage(prompt)} className="rounded-full border bg-background px-3 py-2 text-xs font-medium hover:border-pink-500">
                  {prompt}
                </button>
              ))}
            </div>
          )}
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}
          {isLoading && <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Chefy is thinking...</div>}
          {chatError && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
              <p>{chatError}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => {
                  const previousUser = [...messages].reverse().find((message) => message.role === "user")
                  if (previousUser) handleSendMessage(previousUser.content, previousUser.imageUrl)
                }}
              >
                <RotateCcw className="mr-2 h-3.5 w-3.5" /> Retry
              </Button>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </CardContent>
      <div className="p-4 pt-0">
        {isLoading && <Button variant="ghost" size="sm" className="mb-2 w-full" onClick={() => requestRef.current?.abort()}>Cancel response</Button>}
        <ChatInput onSend={handleSendMessage} isLoading={isLoading} />
      </div>
    </Card>
  )
}
