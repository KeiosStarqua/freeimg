import { createFileRoute } from '@tanstack/react-router'
import { FimgurApp } from '../app/FimgurApp.tsx'

export const Route = createFileRoute('/$')({
  component: FimgurApp,
})
