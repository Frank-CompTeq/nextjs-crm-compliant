'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function NewContactPage() {
  const router = useRouter()
  const { data: session, status } = useSession()

  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [language, setLanguage] = useState<'fr' | 'en' | ''>('')
  const [country, setCountry] = useState('')
  const [province, setProvince] = useState('')
  const [source, setSource] = useState('')
  const [availableTags, setAvailableTags] = useState<Array<{ id: string; name: string }>>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Load tags
  useEffect(() => {
    fetch('/api/tags').then(async (res) => {
      if (res.ok) {
        const data = await res.json()
        setAvailableTags(data.tags || [])
      }
    })
  }, [])

  if (status === 'loading') {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Chargement...</div>
        </div>
      </DashboardLayout>
    )
  }

  if (!session) {
    router.push('/auth/signin')
    return null
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setError('')

    fetch('/api/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        firstName: firstName || undefined,
        lastName: lastName || undefined,
        phone: phone || undefined,
        language: language || undefined,
        country: country || undefined,
        province: province || undefined,
        source: source || undefined,
        tags: selectedTags,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error || 'Erreur lors de la création du contact')
        }
        // Succès, on redirige
        router.push('/contacts')
      })
      .catch((err) => {
        setError(err.message || 'Erreur inconnue')
      })
      .finally(() => {
        setIsSubmitting(false)
      })
  }

  return (
    <DashboardLayout>
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Nouveau Contact</CardTitle>
          <CardDescription>Créer un nouveau contact</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">Prénom</Label>
                <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="lastName">Nom</Label>
                <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Téléphone</Label>
                <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="language">Langue</Label>
                <select
                  id="language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'fr' | 'en' | '')}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- Sélectionner --</option>
                  <option value="fr">Français</option>
                  <option value="en">Anglais</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="country">Pays</Label>
                <Input id="country" value={country} onChange={(e) => setCountry(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="province">Province</Label>
                <Input id="province" value={province} onChange={(e) => setProvince(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="source">Source</Label>
                <Input id="source" value={source} onChange={(e) => setSource(e.target.value)} />
              </div>
              <div>
                <Label>Tags</Label>
                <div className="border rounded-md p-2 max-h-40 overflow-auto">
                  {availableTags.length === 0 && (
                    <div className="text-sm text-gray-500">Aucun tag. Ajoutez des tags dans Settings.</div>
                  )}
                  <div className="grid grid-cols-1 gap-1">
                    {availableTags.map((t) => {
                      const checked = selectedTags.includes(t.name)
                      return (
                        <label key={t.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setSelectedTags((prev) =>
                                e.target.checked
                                  ? [...prev, t.name]
                                  : prev.filter((x) => x !== t.name)
                              )
                            }}
                          />
                          {t.name}
                        </label>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">{error}</div>
            )}

            <div className="flex gap-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Création...' : 'Créer'}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.push('/contacts')}>
                Annuler
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </DashboardLayout>
  )
}


