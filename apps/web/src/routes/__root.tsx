import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { themeColors, tokensCss } from '@freeimg/design-tokens'
import uiCss from '@freeimg/ui/theme.css?raw'
import appCss from '../styles/app.css?raw'

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${themeColors.dark.brand}"/><circle cx="16" cy="16" r="6" fill="${themeColors.dark.onBrand}"/><rect x="9" y="8" width="14" height="16" rx="3" fill="none" stroke="${themeColors.dark.onBrand}" stroke-width="2"/></svg>`
const iconHref = `data:image/svg+xml,${encodeURIComponent(iconSvg)}`

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Freeimg — images on Freenet' },
      { name: 'description', content: 'Decentralized image sharing on Freenet with signed social contracts.' },
      { name: 'color-scheme', content: 'light dark' },
    ],
    links: [{ rel: 'icon', href: iconHref }],
  }),
  shellComponent: RootDocument,
  component: Outlet,
})

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <style dangerouslySetInnerHTML={{ __html: tokensCss + '\n' + uiCss + '\n' + appCss }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
