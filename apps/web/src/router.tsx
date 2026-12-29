import { createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

const basepath =
  typeof location !== 'undefined' ? (location.pathname.match(/^\/v1\/contract\/web\/[^/]+/)?.[0] ?? '') : ''

export function getRouter() {
  const router = createRouter({
    routeTree,
    basepath,
    defaultPreload: 'intent',
    scrollRestoration: true,
  })
  // Start's client hydration overwrites basepath from the build-time env; keep
  // the website mount path so reloads stay under it.
  const update = router.update.bind(router)
  router.update = (opts) => update({ ...opts, basepath })
  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
