import {
  Button,
  Checkbox,
  Container,
  Heading,
  Input,
  Label,
  Select,
  Switch,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import {
  api,
  loadCatalogue,
  PERMISSIONS,
  ROLES,
  type Category,
  type Employee,
  type ProductLite,
} from "../../../lib/api"
import { StatusBadge } from "../../../lib/status-badge"

type Activity = { id: string; summary: string; method: string; path: string; created_at: string }
type Detail = { employee: Employee; activity: Activity[] }

const timeFmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" })

const EmployeeDetailPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const prompt = usePrompt()

  const [detail, setDetail] = useState<Detail | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<ProductLite[]>([])
  const [draft, setDraft] = useState<Employee | null>(null)
  const [filter, setFilter] = useState("")
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [link, setLink] = useState<{ url: string; kind: string } | null>(
    (location.state as { link?: string; kind?: string } | null)?.link
      ? { url: (location.state as any).link, kind: (location.state as any).kind }
      : null
  )

  const load = useCallback(async () => {
    try {
      const [d, cat] = await Promise.all([api<Detail>(`/admin/employees/${id}`), loadCatalogue()])
      setDetail(d)
      setDraft(d.employee)
      setCategories(cat.categories)
      setProducts(cat.products)
    } catch (err) {
      setLoadError((err as Error).message)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  // Products grouped by category; a product in several categories appears in each.
  const groups = useMemo(() => {
    const byCat = new Map<string, ProductLite[]>()
    const none: ProductLite[] = []
    for (const p of products) {
      const cats = p.categories ?? []
      if (!cats.length) none.push(p)
      for (const c of cats) byCat.set(c.id, [...(byCat.get(c.id) ?? []), p])
    }
    const list = categories.map((c) => ({ category: c, products: byCat.get(c.id) ?? [] }))
    return { list, none }
  }, [categories, products])

  if (loadError) {
    return (
      <Container>
        <Heading level="h1">Employee</Heading>
        <Text className="text-ui-fg-subtle mt-2">{loadError}</Text>
      </Container>
    )
  }
  if (!detail || !draft) {
    return <Container><Text>Loading…</Text></Container>
  }

  const catSet = new Set(draft.category_ids)
  const prodSet = new Set(draft.product_ids)
  const viaCategory = (p: ProductLite) => (p.categories ?? []).some((c) => catSet.has(c.id))
  const effective = products.filter((p) => prodSet.has(p.id) || viaCategory(p))
  const dirty = JSON.stringify(draft) !== JSON.stringify(detail.employee)
  const q = filter.trim().toLowerCase()
  const match = (p: ProductLite) => !q || p.title.toLowerCase().includes(q)

  const toggleCategory = (cid: string, on: boolean) =>
    setDraft({
      ...draft,
      category_ids: on ? [...draft.category_ids, cid] : draft.category_ids.filter((x) => x !== cid),
    })
  const toggleProduct = (pid: string, on: boolean) =>
    setDraft({
      ...draft,
      product_ids: on ? [...draft.product_ids, pid] : draft.product_ids.filter((x) => x !== pid),
    })

  const save = async () => {
    setSaving(true)
    try {
      const d = await api<Detail>(`/admin/employees/${id}`, {
        method: "POST",
        body: JSON.stringify({
          name: draft.name,
          phone: draft.phone || null,
          role: draft.role,
          status: draft.status,
          can_edit_products: draft.can_edit_products,
          can_manage_inventory: draft.can_manage_inventory,
          can_view_orders: draft.can_view_orders,
          can_manage_prices: draft.can_manage_prices,
          category_ids: draft.category_ids,
          product_ids: draft.product_ids,
        }),
      })
      setDetail(d)
      setDraft(d.employee)
      toast.success("Changes saved. They apply to the employee straight away.")
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const setStatus = async (status: "active" | "disabled") => {
    try {
      const d = await api<Detail>(`/admin/employees/${id}`, {
        method: "POST",
        body: JSON.stringify({ status }),
      })
      setDetail(d)
      setDraft({ ...draft, status: d.employee.status })
      toast.success(status === "disabled" ? "Account disabled. They're signed out of the admin." : "Account enabled.")
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const makeLink = async () => {
    try {
      const r = await api<{ url: string; kind: string; expires: string }>(
        `/admin/employees/${id}/link`,
        { method: "POST" }
      )
      setLink({ url: r.url, kind: r.kind })
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const remove = async () => {
    const ok = await prompt({
      title: `Delete ${detail.employee.name}?`,
      description: "Their admin login and all their access are removed. This can't be undone.",
      confirmText: "Delete employee",
      cancelText: "Cancel",
    })
    if (!ok) return
    try {
      await api(`/admin/employees/${id}`, { method: "DELETE" })
      toast.success("Employee deleted.")
      navigate("/employees")
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const e = detail.employee

  return (
    <div className="flex flex-col gap-y-3 pb-16">
      {/* Header */}
      <Container className="divide-y p-0">
        <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-4">
          <div className="flex flex-col gap-y-1">
            <Link to="/employees" className="text-ui-fg-subtle txt-compact-small">← Employees</Link>
            <div className="flex items-center gap-x-2">
              <Heading level="h1">{e.name}</Heading>
              <StatusBadge employee={e} />
            </div>
            <Text size="small" className="text-ui-fg-subtle">
              {e.email}, {e.role}.
              {e.last_active_at ? ` Last active ${timeFmt.format(new Date(e.last_active_at))}.` : " Not signed in yet."}
            </Text>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="small" variant="secondary" onClick={makeLink}>
              {e.invite_accepted ? "Password reset link" : "New invite link"}
            </Button>
            <Button size="small" variant="secondary"
              onClick={() => setStatus(e.status === "active" ? "disabled" : "active")}>
              {e.status === "active" ? "Disable account" : "Enable account"}
            </Button>
            <Button size="small" variant="danger" onClick={remove}>Delete</Button>
          </div>
        </div>
        {link && (
          <div className="flex flex-col gap-y-2 px-6 py-4">
            <Text size="small" weight="plus">
              {link.kind === "invite"
                ? `Invite link for ${e.email}. Send it to them; they set their own password. Works once.`
                : `Password reset link for ${e.email}. Expires in 15 minutes.`}
            </Text>
            <div className="flex gap-x-2">
              <Input readOnly value={link.url} onFocus={(ev) => ev.currentTarget.select()} />
              <Button variant="secondary" type="button"
                onClick={() => navigator.clipboard.writeText(link.url).then(() => toast.success("Link copied"))}>
                Copy
              </Button>
            </div>
          </div>
        )}
      </Container>

      {/* Details + permissions */}
      <Container className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-y-3">
          <Heading level="h2">Details</Heading>
          <div className="flex flex-col gap-y-1">
            <Label htmlFor="d-name">Full name</Label>
            <Input id="d-name" value={draft.name} onChange={(ev) => setDraft({ ...draft, name: ev.target.value })} />
          </div>
          <div className="flex flex-col gap-y-1">
            <Label htmlFor="d-phone">Phone</Label>
            <Input id="d-phone" value={draft.phone ?? ""} onChange={(ev) => setDraft({ ...draft, phone: ev.target.value })} />
          </div>
          <div className="flex flex-col gap-y-1">
            <Label>Role</Label>
            <Select value={draft.role} onValueChange={(v) => setDraft({ ...draft, role: v })}>
              <Select.Trigger><Select.Value /></Select.Trigger>
              <Select.Content>
                {[...new Set([...ROLES, draft.role])].map((r) => (
                  <Select.Item key={r} value={r}>{r}</Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
        </div>
        <div className="flex flex-col gap-y-3">
          <Heading level="h2">Permissions</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Apply only to the products assigned below. Viewing assigned products is always allowed.
            Creating or deleting products, settings, customers, price lists and employees are
            always owner-only.
          </Text>
          {PERMISSIONS.map((p) => (
            <div key={p.key} className="flex items-start justify-between gap-x-4">
              <div>
                <Label htmlFor={`perm-${p.key}`}>{p.label}</Label>
                <Text size="xsmall" className="text-ui-fg-subtle">{p.hint}</Text>
              </div>
              <Switch id={`perm-${p.key}`} checked={draft[p.key]}
                onCheckedChange={(v) => setDraft({ ...draft, [p.key]: v })} />
            </div>
          ))}
        </div>
      </Container>

      {/* Product access */}
      <Container className="flex flex-col gap-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Heading level="h2">Product access</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              Tick a category to give access to all its products, including ones added later. Or
              tick individual products. Currently: {draft.category_ids.length} categor
              {draft.category_ids.length === 1 ? "y" : "ies"}, {draft.product_ids.length} individual
              product{draft.product_ids.length === 1 ? "" : "s"}, giving access to{" "}
              <strong>{effective.length}</strong> of {products.length} products.
            </Text>
          </div>
          <Input placeholder="Filter products" value={filter} onChange={(ev) => setFilter(ev.target.value)} className="max-w-[220px]" />
        </div>

        {[...groups.list, ...(groups.none.length ? [{ category: null, products: groups.none }] : [])].map(
          ({ category, products: items }) => {
            const shown = items.filter(match)
            if (q && !shown.length) return null
            const catOn = category ? catSet.has(category.id) : false
            return (
              <div key={category?.id ?? "none"} className="border-ui-border-base border-t pt-3">
                <div className="flex items-center gap-x-2">
                  {category ? (
                    <>
                      <Checkbox id={`cat-${category.id}`} checked={catOn}
                        onCheckedChange={(v) => toggleCategory(category.id, v === true)} />
                      <Label htmlFor={`cat-${category.id}`} weight="plus">
                        {category.name}: all products ({items.length})
                      </Label>
                    </>
                  ) : (
                    <Text size="small" weight="plus">Not in any category</Text>
                  )}
                </div>
                <div className="mt-2 grid gap-x-6 gap-y-1 pl-6 md:grid-cols-2">
                  {shown.map((p) => {
                    const inherited = viaCategory(p)
                    return (
                      <div key={`${category?.id}-${p.id}`} className="flex items-center gap-x-2">
                        <Checkbox id={`p-${category?.id}-${p.id}`} checked={inherited || prodSet.has(p.id)}
                          disabled={inherited}
                          onCheckedChange={(v) => toggleProduct(p.id, v === true)} />
                        <Label htmlFor={`p-${category?.id}-${p.id}`} className="font-normal">
                          {p.title}
                          {inherited && <span className="text-ui-fg-muted"> (via category)</span>}
                          {p.status !== "published" && <span className="text-ui-fg-muted"> ({p.status})</span>}
                        </Label>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          }
        )}
      </Container>

      {/* Activity */}
      <Container className="flex flex-col gap-y-2">
        <Heading level="h2">Recent activity</Heading>
        {detail.activity.length === 0 ? (
          <Text size="small" className="text-ui-fg-subtle">No changes made by this employee yet.</Text>
        ) : (
          detail.activity.map((a) => (
            <div key={a.id} className="flex justify-between gap-x-4 border-ui-border-base border-b py-1">
              <Text size="small">{a.summary}</Text>
              <Text size="xsmall" className="text-ui-fg-subtle whitespace-nowrap">
                {timeFmt.format(new Date(a.created_at))}
              </Text>
            </div>
          ))
        )}
      </Container>

      {/* Save bar */}
      {dirty && (
        <div className="bg-ui-bg-base border-ui-border-base fixed bottom-0 right-0 z-50 flex w-full items-center justify-end gap-x-2 border-t px-6 py-3 shadow-elevation-card-rest">
          <Text size="small" className="text-ui-fg-subtle mr-auto">You have unsaved changes.</Text>
          <Button variant="secondary" onClick={() => setDraft(detail.employee)}>Discard</Button>
          <Button isLoading={saving} onClick={save}>Save changes</Button>
        </div>
      )}
    </div>
  )
}

export default EmployeeDetailPage
