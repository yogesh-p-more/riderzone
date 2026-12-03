"use client"

import { useList } from "@/lib/local-lists"
import { RecentlyViewed } from "./StoredProducts"

export function RecentlyViewedSection({ currentId }: { currentId: string }) {
  const ids = useList("rz:recent")
  return <RecentlyViewed ids={ids} excludeId={currentId} />
}
