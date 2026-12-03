"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTransition } from "react"

export function SortSelect({
  value,
  options,
}: {
  value: string
  options: { key: string; label: string }[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  return (
    <label className="d-flex align-items-center gap-1">
      <span className="text-muted-rz">Sort by</span>
      <select
        className="form-select"
        value={value}
        onChange={(e) => {
          const params = new URLSearchParams(searchParams.toString())
          params.set("sort", e.target.value)
          params.delete("show")
          startTransition(() => router.replace(`${pathname}?${params}`, { scroll: false }))
        }}
      >
        {options.map((o) => (
          <option key={o.key} value={o.key}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}
