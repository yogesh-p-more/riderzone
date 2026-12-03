import { Badge } from "@medusajs/ui"
import type { Employee } from "./api"

export function StatusBadge({ employee }: { employee: Employee }) {
  if (employee.status === "disabled") return <Badge color="red">Disabled</Badge>
  if (!employee.invite_accepted) return <Badge color="orange">Invited</Badge>
  return <Badge color="green">Active</Badge>
}
