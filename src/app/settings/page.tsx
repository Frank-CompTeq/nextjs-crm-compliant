'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Settings, User, Mail, Database, Shield, Bell, Tag as TagIcon, Trash2, Plus } from 'lucide-react'

interface UserSettings {
  email: string
  name: string
  role: string
  createdAt: Date
}

interface SystemSettings {
  emailFrom: string
  sesRegion: string
  aiEndpointUrl: string
  nextAuthUrl: string
}

export default function SettingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null)
  const [systemSettings, setSystemSettings] = useState<SystemSettings | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [tags, setTags] = useState<Array<{ id: string; name: string }>>([])
  const [newTag, setNewTag] = useState('')

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/signin')
      return
    }

    // Load settings data
    const fetchSettings = async () => {
      try {
        // In a real app, this would be an API call
        setUserSettings({
          email: session.user?.email || '',
          name: session.user?.name || '',
          role: session.user?.role || 'USER',
          createdAt: new Date('2024-01-01'),
        })

        setSystemSettings({
          emailFrom: 'CompTeq <noreply@compteq.com>',
          sesRegion: 'ca-central-1',
          aiEndpointUrl: 'https://api.openai.com/v1/chat/completions',
          nextAuthUrl: 'http://localhost:3000',
        })
        // Load tags
        const res = await fetch('/api/tags')
        if (res.ok) {
          const data = await res.json()
          setTags(data.tags || [])
        }
      } catch (error) {
        console.error('Error fetching settings:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchSettings()
  }, [session, status, router])

  if (status === 'loading' || isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Chargement...</div>
        </div>
      </DashboardLayout>
    )
  }

  if (!session) {
    return null
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Paramètres</h1>
          <p className="text-gray-600">
            Gérez vos préférences et la configuration du système
          </p>
        </div>

        {/* User Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="h-5 w-5 mr-2" />
              Profil Utilisateur
            </CardTitle>
            <CardDescription>
              Vos informations personnelles et préférences
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Nom complet</Label>
                <Input
                  id="name"
                  value={userSettings?.name || ''}
                  onChange={(e) => setUserSettings(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={userSettings?.email || ''}
                  disabled
                  className="bg-gray-50"
                />
                <p className="text-xs text-gray-500 mt-1">
                  L'email ne peut pas être modifié
                </p>
              </div>
              <div>
                <Label htmlFor="role">Rôle</Label>
                <div className="flex items-center space-x-2">
                  <Input
                    id="role"
                    value={userSettings?.role || ''}
                    disabled
                    className="bg-gray-50"
                  />
                  <Badge variant="secondary">
                    {userSettings?.role}
                  </Badge>
                </div>
              </div>
              <div>
                <Label htmlFor="createdAt">Membre depuis</Label>
                <Input
                  id="createdAt"
                  value={userSettings?.createdAt ? new Intl.DateTimeFormat('fr-CA').format(userSettings.createdAt) : ''}
                  disabled
                  className="bg-gray-50"
                />
              </div>
            </div>
            <div className="flex space-x-2">
              <Button>Enregistrer les modifications</Button>
              <Button variant="outline">Changer le mot de passe</Button>
            </div>
          </CardContent>
        </Card>

        {/* Email Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Mail className="h-5 w-5 mr-2" />
              Configuration Email
            </CardTitle>
            <CardDescription>
              Paramètres Amazon SES et envoi d'emails
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="emailFrom">Email expéditeur</Label>
                <Input
                  id="emailFrom"
                  value={systemSettings?.emailFrom || ''}
                  onChange={(e) => setSystemSettings(prev => prev ? { ...prev, emailFrom: e.target.value } : null)}
                  placeholder="CompTeq <noreply@votre-domaine.com>"
                />
              </div>
              <div>
                <Label htmlFor="sesRegion">Région SES</Label>
                <Input
                  id="sesRegion"
                  value={systemSettings?.sesRegion || ''}
                  onChange={(e) => setSystemSettings(prev => prev ? { ...prev, sesRegion: e.target.value } : null)}
                  placeholder="ca-central-1"
                />
              </div>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Configuration DNS requise</h4>
              <div className="text-sm text-blue-800 space-y-1">
                <p>• SPF: <code>v=spf1 include:amazonses.com ~all</code></p>
                <p>• DKIM: Configuré via Amazon SES</p>
                <p>• DMARC: <code>v=DMARC1; p=quarantine</code></p>
              </div>
            </div>
            <Button variant="outline">Tester la configuration email</Button>
          </CardContent>
        </Card>

        {/* Tags Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TagIcon className="h-5 w-5 mr-2" />
              Tags
            </CardTitle>
            <CardDescription>
              Gérer la liste des tags disponibles
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                if (!newTag.trim()) return
                const res = await fetch('/api/tags', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ name: newTag.trim() }),
                })
                if (res.ok) {
                  const created = await res.json()
                  setTags((prev) => [...prev, created])
                  setNewTag('')
                }
              }}
              className="flex gap-2"
            >
              <Input
                placeholder="Nouveau tag (ex: vip)"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
              />
              <Button type="submit">
                <Plus className="h-4 w-4 mr-2" />
                Ajouter
              </Button>
            </form>

            <div className="space-y-2">
              {tags.length === 0 && <div className="text-sm text-gray-500">Aucun tag défini.</div>}
              {tags.map((t) => (
                <div key={t.id} className="flex items-center justify-between border rounded-md p-2">
                  <div className="flex items-center gap-2">
                    <TagIcon className="h-4 w-4 text-gray-500" />
                    <span>{t.name}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={async () => {
                      const res = await fetch(`/api/tags/${t.id}`, { method: 'DELETE' })
                      if (res.ok) {
                        setTags((prev) => prev.filter((x) => x.id !== t.id))
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* AI Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Shield className="h-5 w-5 mr-2" />
              Configuration IA
            </CardTitle>
            <CardDescription>
              Service d'intelligence artificielle pour les réponses automatiques
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="aiEndpointUrl">Endpoint IA</Label>
              <Input
                id="aiEndpointUrl"
                value={systemSettings?.aiEndpointUrl || ''}
                onChange={(e) => setSystemSettings(prev => prev ? { ...prev, aiEndpointUrl: e.target.value } : null)}
                placeholder="https://api.openai.com/v1/chat/completions"
              />
              <p className="text-xs text-gray-500 mt-1">
                URL du service IA pour générer des réponses automatiques
              </p>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg">
              <h4 className="font-medium text-yellow-900 mb-2">Service IA optionnel</h4>
              <p className="text-sm text-yellow-800">
                Si non configuré, le système utilisera des réponses prédéfinies.
              </p>
            </div>
            <Button variant="outline">Tester la connexion IA</Button>
          </CardContent>
        </Card>

        {/* System Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Database className="h-5 w-5 mr-2" />
              Informations Système
            </CardTitle>
            <CardDescription>
              État du système et métriques
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 border rounded-lg">
                <div className="text-2xl font-bold text-green-600">En ligne</div>
                <div className="text-sm text-gray-600">Statut API</div>
              </div>
              <div className="text-center p-4 border rounded-lg">
                <div className="text-2xl font-bold text-blue-600">PostgreSQL</div>
                <div className="text-sm text-gray-600">Base de données</div>
              </div>
              <div className="text-center p-4 border rounded-lg">
                <div className="text-2xl font-bold text-purple-600">SES</div>
                <div className="text-sm text-gray-600">Service email</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Bell className="h-5 w-5 mr-2" />
              Notifications
            </CardTitle>
            <CardDescription>
              Préférences de notifications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Nouveaux leads</div>
                  <div className="text-sm text-gray-600">Notifier lors de nouveaux leads</div>
                </div>
                <Button variant="outline" size="sm">Activé</Button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Campagnes envoyées</div>
                  <div className="text-sm text-gray-600">Confirmer l'envoi de campagnes</div>
                </div>
                <Button variant="outline" size="sm">Activé</Button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Erreurs système</div>
                  <div className="text-sm text-gray-600">Alerter en cas d'erreur</div>
                </div>
                <Button variant="outline" size="sm">Activé</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-between">
          <div className="flex space-x-2">
            <Button variant="outline">Exporter les données</Button>
            <Button variant="outline">Importer les données</Button>
          </div>
          <div className="flex space-x-2">
            <Button variant="destructive">Réinitialiser les paramètres</Button>
            <Button>Enregistrer tout</Button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
