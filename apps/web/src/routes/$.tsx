import { createFileRoute } from '@tanstack/react-router'
import { FreeimgApp } from '../app/FreeimgApp.tsx'

export const Route = createFileRoute('/$')({
  component: FreeimgApp,
})
