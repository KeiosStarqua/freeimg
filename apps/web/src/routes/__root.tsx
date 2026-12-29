import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { tokensCss } from '@fimgur/design-tokens'
import uiCss from '@fimgur/ui/theme.css?raw'
import appCss from '../styles/app.css?raw'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Fimgur — images on Freenet' },
      { name: 'color-scheme', content: 'light dark' },
    ],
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
