"use client"

import { useEffect } from "react"
import { Capacitor } from "@capacitor/core"
import { App } from "@capacitor/app"
import { SplashScreen } from "@capacitor/splash-screen"
import { StatusBar, Style } from "@capacitor/status-bar"

export function NativeBridge() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    let disposed = false
    let removeBackButton: (() => void) | undefined

    async function configureNativeApp() {
      await StatusBar.setOverlaysWebView({ overlay: true })
      await StatusBar.setStyle({ style: Style.Light })
      await StatusBar.setBackgroundColor({ color: "#120b1c" }).catch(() => undefined)

      const listener = await App.addListener("backButton", ({ canGoBack }) => {
        if (canGoBack && window.history.length > 1) {
          window.history.back()
        } else {
          void App.exitApp()
        }
      })
      removeBackButton = () => void listener.remove()

      if (!disposed) await SplashScreen.hide()
    }

    void configureNativeApp().catch(async () => {
      await SplashScreen.hide().catch(() => undefined)
    })

    return () => {
      disposed = true
      removeBackButton?.()
    }
  }, [])

  return null
}
