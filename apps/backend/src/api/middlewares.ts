import {
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
} from '@medusajs/framework/http'
import { SubmitUpiReferenceSchema } from './store/upi-payments/validators'
import { blockDisabledEmployeeLogin, employeeGuard } from './employee-guard'
import { CreateEmployeeSchema, UpdateEmployeeSchema } from './admin/employees/helpers'

export default defineMiddlewares({
  routes: [
    // The product index declares filterable `status` and `sales_channel_ids`, so
    // the route narrows it to published products in the key's sales channels.
    {
      method: ['POST'],
      matcher: '/store/search',
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    {
      method: ['POST'],
      matcher: '/store/upi-payments/:order_id/reference',
      middlewares: [validateAndTransformBody(SubmitUpiReferenceSchema)],
    },

    // ---- Employee access control (see employee-guard.ts) ----
    // Runs before Medusa's own admin route handlers, on every admin request.
    {
      matcher: '/admin*',
      middlewares: [employeeGuard],
    },
    {
      method: ['POST'],
      matcher: '/auth/user/emailpass',
      middlewares: [blockDisabledEmployeeLogin],
    },
    {
      method: ['POST'],
      matcher: '/admin/employees',
      middlewares: [validateAndTransformBody(CreateEmployeeSchema)],
    },
    {
      method: ['POST'],
      matcher: '/admin/employees/:id',
      middlewares: [validateAndTransformBody(UpdateEmployeeSchema)],
    },
  ],
})
