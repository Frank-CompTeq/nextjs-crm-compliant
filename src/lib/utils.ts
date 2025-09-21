import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | null | undefined): string {
  if (!amount) return '$0.00'
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
  }).format(amount)
}

export function formatDate(date: Date | string): string {
  const d = new Date(date)
  if (isNaN(d.getTime())) return '' // date invalide
  return new Intl.DateTimeFormat('fr-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d)
}

export function formatDateTime(date: Date | string): string {
  const d = new Date(date)
  if (isNaN(d.getTime())) return '' // date invalide
  return new Intl.DateTimeFormat('fr-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function isOverdue(date: Date | string | null | undefined): boolean {
  if (!date) return false
  const d = new Date(date)
  if (isNaN(d.getTime())) return false // date invalide
  return d < new Date()
}

export function generateUnsubscribeToken(subscriptionId: string): string {
  const jwt = require('jsonwebtoken')
  return jwt.sign(
    { subscriptionId },
    process.env.NEXTAUTH_SECRET!,
    { expiresIn: '1y' }
  )
}

export function verifyUnsubscribeToken(token: string): { subscriptionId: string } | null {
  const jwt = require('jsonwebtoken')
  try {
    return jwt.verify(token, process.env.NEXTAUTH_SECRET!)
  } catch {
    return null
  }
}
