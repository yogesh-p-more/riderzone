"use client"

import { useSyncExternalStore } from "react"

/**
 * Wishlist and recently-viewed product ids, kept in this browser only
 * (no account needed). Storage can be unavailable (private mode), so every
 * access is guarded and the lists simply start empty.
 */
export type ListKey = "rz:wishlist" | "rz:recent"

const EVENT = "rz:lists"
const EMPTY: string[] = []
const snapshots = new Map<ListKey, { raw: string | null; ids: string[] }>()

function read(key: ListKey): string[] {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(key)
  } catch {
    return EMPTY
  }
  const cached = snapshots.get(key)
  if (cached && cached.raw === raw) {
    return cached.ids
  }
  let ids: string[] = EMPTY
  try {
    const parsed = raw ? JSON.parse(raw) : []
    ids = Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : EMPTY
  } catch {
    ids = EMPTY
  }
  snapshots.set(key, { raw, ids })
  return ids
}

function write(key: ListKey, ids: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // Storage blocked: the change lasts until reload.
    snapshots.set(key, { raw: JSON.stringify(ids), ids })
  }
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}

export function useList(key: ListKey): string[] {
  return useSyncExternalStore(subscribe, () => read(key), () => EMPTY)
}

export function toggleWishlist(id: string): boolean {
  const ids = read("rz:wishlist")
  const has = ids.includes(id)
  write("rz:wishlist", has ? ids.filter((x) => x !== id) : [id, ...ids].slice(0, 50))
  return !has
}

export function removeFromWishlist(id: string) {
  write("rz:wishlist", read("rz:wishlist").filter((x) => x !== id))
}

export function recordView(id: string) {
  const ids = read("rz:recent").filter((x) => x !== id)
  write("rz:recent", [id, ...ids].slice(0, 12))
}

/** Tells the header bag icon to show a new count. */
export function announceBagCount(count: number) {
  window.dispatchEvent(new CustomEvent("rz:bag", { detail: count }))
}
