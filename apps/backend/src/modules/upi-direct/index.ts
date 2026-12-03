import { ModuleProvider, Modules } from "@medusajs/framework/utils"
import UpiDirectProviderService from "./service"

/** Registered in medusa-config.ts with id "upi", giving provider id `pp_upi-direct_upi`. */
export default ModuleProvider(Modules.PAYMENT, {
  services: [UpiDirectProviderService],
})
