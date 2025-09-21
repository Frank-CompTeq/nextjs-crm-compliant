'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'

export default function ContactDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { data: session, status } = useSession()
  const [contact, setContact] = useState<any>(null)
  const [availableTags, setAvailableTags] = useState<Array<{ id: string; name: string }>>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [savingInfo, setSavingInfo] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/signin')
      return
    }

    const load = async () => {
      try {
        const [cRes, tRes] = await Promise.all([
          fetch(`/api/contacts/${params.id}`),
          fetch('/api/tags'),
        ])
        if (cRes.ok) {
          const c = await cRes.json()
          setContact(c)
          setSelectedTags(c.tags || [])
        }
        if (tRes.ok) {
          const data = await tRes.json()
          setAvailableTags(data.tags || [])
        }
      } catch (e) {
        setError('Erreur de chargement')
      }
    }

    load()
  }, [session, status, params?.id, router])

  const saveTags = async () => {
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/contacts/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tags: selectedTags }),
      })
      if (!res.ok) throw new Error('Erreur sauvegarde')
      const updated = await res.json()
      setContact(updated)
    } catch (e: any) {
      setError(e.message || 'Erreur')
    } finally {
      setSaving(false)
    }
  }

  const saveInfo = async () => {
    setSavingInfo(true)
    setError('')
    try {
      const res = await fetch(`/api/contacts/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: contact.firstName ?? undefined,
          lastName: contact.lastName ?? undefined,
          phone: contact.phone ?? undefined,
          language: contact.language ? contact.language : undefined,
          country: contact.country ?? undefined,
          province: contact.province ?? undefined,
          source: contact.source ?? undefined,
        }),
      })
      if (!res.ok) throw new Error('Erreur sauvegarde')
      const updated = await res.json()
      setContact(updated)
    } catch (e: any) {
      setError(e.message || 'Erreur')
    } finally {
      setSavingInfo(false)
    }
  }

  if (status === 'loading' || !contact) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Chargement...</div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <Card className="max-w-3xl mx-auto">
        <CardHeader>
          <CardTitle>Contact</CardTitle>
          <CardDescription>Éditer les tags du contact</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Email</Label>
              <Input value={contact.email} disabled className="bg-gray-50" />
            </div>
            <div>
              <Label>Prénom</Label>
              <Input value={contact.firstName || ''} onChange={(e) => setContact((c: any) => ({ ...c, firstName: e.target.value }))} />
            </div>
            <div>
              <Label>Nom</Label>
              <Input value={contact.lastName || ''} onChange={(e) => setContact((c: any) => ({ ...c, lastName: e.target.value }))} />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input value={contact.phone || ''} onChange={(e) => setContact((c: any) => ({ ...c, phone: e.target.value }))} />
            </div>
            <div>
              <Label>Langue</Label>
              <select
                className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                value={contact.language || ''}
                onChange={(e) => setContact((c: any) => ({ ...c, language: e.target.value }))}
              >
                <option value="">-- Sélectionner --</option>
                <option value="fr">Français</option>
                <option value="en">Anglais</option>
              </select>
            </div>
            <div>
              <Label>Pays</Label>
              <Input value={contact.country || ''} onChange={(e) => setContact((c: any) => ({ ...c, country: e.target.value }))} />
            </div>
            <div>
              <Label>Province</Label>
              <Input value={contact.province || ''} onChange={(e) => setContact((c: any) => ({ ...c, province: e.target.value }))} />
            </div>
            <div>
              <Label>Source</Label>
              <Input value={contact.source || ''} onChange={(e) => setContact((c: any) => ({ ...c, source: e.target.value }))} />
            </div>
          </div>
          <div className="mt-2">
            <Button onClick={saveInfo} disabled={savingInfo}>
              {savingInfo ? 'Enregistrement...' : 'Enregistrer les infos'}
            </Button>
          </div>

          <div>
            <Label>Tags</Label>
            <div className="border rounded-md p-2 max-h-48 overflow-auto mt-1">
              {availableTags.length === 0 && (
                <div className="text-sm text-gray-500">Aucun tag disponible.</div>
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
            <div className="mt-2 flex gap-2">
              <Button onClick={saveTags} disabled={saving}>
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </Button>
              <Button variant="outline" onClick={() => router.push('/contacts')}>Retour</Button>
            </div>
            {error && <div className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</div>}
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  )
}


