import { Module } from "@medusajs/framework/utils"
import EmployeeModuleService from "./service"

export const EMPLOYEE_MODULE = "employee"

export default Module(EMPLOYEE_MODULE, {
  service: EmployeeModuleService,
})
