import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Users } from "@medusajs/icons"
import {
  Button,
  Checkbox,
  Container,
  Heading,
  Input,
  Label,
  Select,
  Table,
  Text,
  toast,
} from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { api, loadCatalogue, PERMISSIONS, ROLES, type Category, type Employee } from "../../lib/api"
import { StatusBadge } from "../../lib/status-badge"

const dateFmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" })
const timeFmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" })

const EMPTY = {
  name: "",
  email: "",
  phone: "",
  role: ROLES[0],
  status: "active" as "active" | "disabled",
  can_edit_products: false,
  can_manage_inventory: true,
  can_view_orders: false,
  can_manage_prices: false,
}

/**
 * Employees: restricted admin logins. The owner creates them here, chooses
 * which products/categories each can access and what they may do.
 */
const EmployeesPage = () => {
  const navigate = useNavigate()
  const [employees, setEmployees] = useState<Employee[] | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [productNames, setProductNames] = useState<Map<string, string>>(new Map())
  const [forbidden, setForbidden] = useState(false)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const [e, cat] = await Promise.all([
        api<{ employees: Employee[] }>("/admin/employees"),
        loadCatalogue(),
      ])
      setEmployees(e.employees)
      setCategories(cat.categories)
      setProductNames(new Map(cat.products.map((p) => [p.id, p.title])))
    } catch (err) {
      if (/owner|access/i.test((err as Error).message)) setForbidden(true)
      else toast.error((err as Error).message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const categoryName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories])

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const r = await api<{ employee: Employee; invite_url: string }>("/admin/employees", {
        method: "POST",
        body: JSON.stringify({ ...form, phone: form.phone || null }),
      })
      toast.success(`${r.employee.name} created. Now choose what they can access.`)
      navigate(`/employees/${r.employee.id}`, { state: { link: r.invite_url, kind: "invite" } })
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (forbidden) {
    return (
      <Container>
        <Heading level="h1">Employees</Heading>
        <Text className="text-ui-fg-subtle mt-2">Only the store owner can manage employees.</Text>
      </Container>
    )
  }

  return (
    <div className="flex flex-col gap-y-3">
      <Container className="divide-y p-0">
        <div className="flex items-start justify-between gap-x-4 px-6 py-4">
          <div>
            <Heading level="h1">Employees</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              Staff logins for this admin. Each employee sees only the products and categories you
              assign, and can do only what you allow. Admin users added under Settings → Users have
              full owner access.
            </Text>
          </div>
          {!creating && (
            <Button size="small" onClick={() => setCreating(true)}>
              Create employee
            </Button>
          )}
        </div>

        {creating && (
          <form onSubmit={create} className="flex flex-col gap-y-4 px-6 py-4">
            <Heading level="h2">New employee</Heading>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-y-1">
                <Label htmlFor="e-name">Full name</Label>
                <Input id="e-name" required minLength={2} value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="flex flex-col gap-y-1">
                <Label htmlFor="e-email">Email (their login)</Label>
                <Input id="e-email" type="email" required value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="flex flex-col gap-y-1">
                <Label htmlFor="e-phone">Phone (optional)</Label>
                <Input id="e-phone" type="tel" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="flex flex-col gap-y-1">
                <Label>Role</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                  <Select.Trigger><Select.Value /></Select.Trigger>
                  <Select.Content>
                    {ROLES.map((r) => <Select.Item key={r} value={r}>{r}</Select.Item>)}
                  </Select.Content>
                </Select>
              </div>
              <div className="flex flex-col gap-y-1">
                <Label>Account status</Label>
                <Select value={form.status}
                  onValueChange={(v) => setForm({ ...form, status: v as "active" | "disabled" })}>
                  <Select.Trigger><Select.Value /></Select.Trigger>
                  <Select.Content>
                    <Select.Item value="active">Active</Select.Item>
                    <Select.Item value="disabled">Disabled</Select.Item>
                  </Select.Content>
                </Select>
              </div>
            </div>
            <div className="flex flex-col gap-y-2">
              <Label>What they can do (with assigned products only)</Label>
              {PERMISSIONS.map((p) => (
                <div key={p.key} className="flex items-start gap-x-2">
                  <Checkbox id={`new-${p.key}`} checked={form[p.key]}
                    onCheckedChange={(v) => setForm({ ...form, [p.key]: v === true })} />
                  <div>
                    <Label htmlFor={`new-${p.key}`}>{p.label}</Label>
                    <Text size="xsmall" className="text-ui-fg-subtle">{p.hint}</Text>
                  </div>
                </div>
              ))}
            </div>
            <Text size="small" className="text-ui-fg-subtle">
              They'll get an invite link to set their own password. You choose their products on
              the next screen.
            </Text>
            <div className="flex gap-x-2">
              <Button type="submit" isLoading={saving}>Create and assign products</Button>
              <Button type="button" variant="secondary"
                onClick={() => { setCreating(false); setForm(EMPTY) }}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Container>

      <Container className="p-0">
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Employee</Table.HeaderCell>
              <Table.HeaderCell>Role</Table.HeaderCell>
              <Table.HeaderCell>Status</Table.HeaderCell>
              <Table.HeaderCell>Categories</Table.HeaderCell>
              <Table.HeaderCell>Products</Table.HeaderCell>
              <Table.HeaderCell>Created</Table.HeaderCell>
              <Table.HeaderCell>Last active</Table.HeaderCell>
              <Table.HeaderCell />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {employees?.length === 0 && (
              <Table.Row>
                <Table.Cell className="text-ui-fg-subtle">No employees yet.</Table.Cell>
              </Table.Row>
            )}
            {employees?.map((e) => (
              <Table.Row key={e.id}>
                <Table.Cell>
                  <div className="flex flex-col">
                    <Text size="small" weight="plus">{e.name}</Text>
                    <Text size="xsmall" className="text-ui-fg-subtle">{e.email}</Text>
                  </div>
                </Table.Cell>
                <Table.Cell>{e.role}</Table.Cell>
                <Table.Cell><StatusBadge employee={e} /></Table.Cell>
                <Table.Cell>
                  {e.category_ids.length
                    ? e.category_ids.map((id) => categoryName.get(id) ?? "Deleted").join(", ")
                    : "—"}
                </Table.Cell>
                <Table.Cell>
                  {e.product_ids.length
                    ? e.product_ids.length <= 2
                      ? e.product_ids.map((id) => productNames.get(id) ?? "Deleted").join(", ")
                      : `${e.product_ids.length} products`
                    : "—"}
                </Table.Cell>
                <Table.Cell>{dateFmt.format(new Date(e.created_at))}</Table.Cell>
                <Table.Cell>
                  {e.last_active_at ? timeFmt.format(new Date(e.last_active_at)) : "Never"}
                </Table.Cell>
                <Table.Cell className="text-right">
                  <Button size="small" variant="secondary" asChild>
                    <Link to={`/employees/${e.id}`}>Edit access</Link>
                  </Button>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Employees",
  icon: Users,
})

export default EmployeesPage
