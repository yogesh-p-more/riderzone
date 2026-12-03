// Hides admin menu links an employee can't use. Convenience only: every
// restriction is enforced by the backend (src/api/employee-guard.ts).
;(function () {
  var style = document.createElement("style")
  document.head.appendChild(style)
  var me = null

  function apply() {
    if (!me || !me.is_employee) {
      style.textContent = ""
      return
    }
    var hide = ["/app/customers", "/app/draft-orders", "/app/promotions", "/app/price-lists", "/app/settings", "/app/employees", "/app/reservations"]
    if (!me.can_view_orders) hide.push("/app/orders")
    style.textContent = hide
      .map(function (h) { return 'a[href^="' + h + '"]' })
      .join(",") + "{display:none !important}"
    // Medusa opens Orders after login; send employees without order access to Products.
    if (!me.can_view_orders && /^\/app\/?(orders.*)?$/.test(location.pathname)) {
      history.replaceState(null, "", "/app/products")
      dispatchEvent(new PopStateEvent("popstate"))
    }
  }

  function check() {
    if (/\/app\/(login|invite|reset-password)/.test(location.pathname)) {
      me = null
      apply()
      return
    }
    fetch("/admin/employee-access/me", { credentials: "include" })
      .then(function (r) { return r.ok ? r.json() : null })
      .then(function (data) {
        me = data
        apply()
      })
      .catch(function () {})
  }

  // Re-check on navigation (login happens without a page reload).
  var last = ""
  setInterval(function () {
    if (location.pathname !== last) {
      last = location.pathname
      check()
    }
  }, 700)
})()
