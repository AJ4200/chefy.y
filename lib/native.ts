"use client"

import { Capacitor } from "@capacitor/core"
import { Haptics, ImpactStyle } from "@capacitor/haptics"

export async function nativeImpact(style: ImpactStyle = ImpactStyle.Light) {
  if (!Capacitor.isNativePlatform()) return
  try {
    await Haptics.impact({ style })
  } catch {
    // Haptics are an enhancement and may be unavailable on an emulator or restricted device.
  }
}
