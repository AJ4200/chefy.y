"use client"

import { useRef, useState } from "react"
import { AlertTriangle, Download, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { clearAllAppData, exportAllData, importData } from "@/lib/storage"

export function DataControls() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState("")
  const [confirmClear, setConfirmClear] = useState(false)

  function exportData() {
    const blob = new Blob([JSON.stringify(exportAllData(), null, 2)], { type: "application/json" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `chefy-y-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(link.href)
    setStatus("Your Chefy.Y backup has been downloaded.")
  }

  function importBackup(file?: File) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (
          parsed.savedRecipes !== undefined && !Array.isArray(parsed.savedRecipes) ||
          parsed.chatHistories !== undefined && !Array.isArray(parsed.chatHistories) ||
          parsed.cookingPreferences !== undefined && typeof parsed.cookingPreferences !== "object"
        ) {
          throw new Error("This backup does not have the expected Chefy.Y format.")
        }
        importData(parsed)
        setStatus("Backup imported. Reload the page to see all restored data.")
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "The backup could not be imported.")
      }
    }
    reader.readAsText(file)
    if (inputRef.current) inputRef.current.value = ""
  }

  function clearData() {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    clearAllAppData()
    setConfirmClear(false)
    setStatus("All Chefy.Y data was removed from this browser.")
  }

  return (
    <Card className="glass-panel">
      <CardHeader>
        <CardTitle>Your data, your device</CardTitle>
        <CardDescription>These controls act only on this browser. Backups include saved recipes, notes, ratings, chats, preferences, and meal plans.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Button variant="outline" className="h-12" onClick={exportData}><Download className="mr-2 h-4 w-4" /> Download backup</Button>
          <Button variant="outline" className="h-12" onClick={() => inputRef.current?.click()}><Upload className="mr-2 h-4 w-4" /> Import backup</Button>
          <input ref={inputRef} type="file" accept="application/json,.json" className="sr-only" onChange={(event) => importBackup(event.target.files?.[0])} />
        </div>
        <Button variant="destructive" className="w-full" onClick={clearData}>
          {confirmClear ? <AlertTriangle className="mr-2 h-4 w-4" /> : <Trash2 className="mr-2 h-4 w-4" />}
          {confirmClear ? "Confirm: permanently clear all local data" : "Clear all Chefy.Y data"}
        </Button>
        {confirmClear && <Button variant="ghost" size="sm" className="w-full" onClick={() => setConfirmClear(false)}>Cancel</Button>}
        <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{status}</p>
      </CardContent>
    </Card>
  )
}
