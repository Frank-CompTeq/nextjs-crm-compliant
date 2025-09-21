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
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Users, Plus, Search, Mail, Phone, Globe } from 'lucide-react'
import { formatDate } from '@/lib/utils'

interface Contact {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  phone: string | null
  language: string | null
  country: string | null
  province: string | null
  source: string | null
  tags: string[]
  organisation: {
    name: string
  } | null
  createdAt: Date
  consents: Array<{
    id: string
    channel: string
    purpose: string
    mode: string
    obtainedAt: Date
  }>
  subscriptions?: Array<{
    id: string
    status: string
    list: {
      name: string
    }
  }>
}

function ContactTable({ contacts }: { contacts: Contact[] }) {
  const router = useRouter()

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nom</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Téléphone</TableHead>
          <TableHead>Organisation</TableHead>
          <TableHead>Source</TableHead>
          <TableHead>Langue</TableHead>
          <TableHead>Consentements</TableHead>
          <TableHead>Créé le</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {contacts.map((contact) => (
          <TableRow key={contact.id}>
            <TableCell>
              <div className="font-medium">
                {contact.firstName} {contact.lastName}
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-center">
                <Mail className="h-4 w-4 mr-2" />
                {contact.email}
              </div>
            </TableCell>
            <TableCell>
              {contact.phone ? (
                <div className="flex items-center">
                  <Phone className="h-4 w-4 mr-2" />
                  {contact.phone}
                </div>
              ) : (
                <span className="text-gray-400">-</span>
              )}
            </TableCell>
            <TableCell>
              {contact.organisation ? (
                <div className="flex items-center">
                  <Globe className="h-4 w-4 mr-2" />
                  {contact.organisation.name}
                </div>
              ) : (
                <span className="text-gray-400">-</span>
              )}
            </TableCell>
            <TableCell>
              {contact.source ? (
                <Badge variant="secondary">{contact.source}</Badge>
              ) : (
                <span className="text-gray-400">-</span>
              )}
            </TableCell>
            <TableCell>
              <Badge variant="outline">
                {contact.language?.toUpperCase() || 'N/A'}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1">
                {contact.consents.map((consent) => (
                  <Badge 
                    key={consent.id} 
                    variant={consent.mode === 'EXPRESS' ? 'success' : 'warning'}
                    className="text-xs"
                  >
                    {consent.channel}
                  </Badge>
                ))}
              </div>
            </TableCell>
            <TableCell>
              {formatDate(contact.createdAt)}
            </TableCell>
            <TableCell>
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push(`/contacts/${contact.id}`)}
                >
                  Modifier
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={async () => {
                    if (!confirm('Supprimer ce contact ? Cette action est irréversible.')) return
                    const res = await fetch(`/api/contacts/${contact.id}`, { method: 'DELETE' })
                    if (res.ok) {
                      // Rafraîchir la liste
                      window.location.reload()
                    }
                  }}
                >
                  Supprimer
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export default function ContactsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/signin')
      return
    }

    const fetchContacts = async () => {
      try {
        const res = await fetch('/api/contacts')
        if (!res.ok) throw new Error('Erreur API')
        const data = await res.json()
        const normalized = (data.contacts || []).map((c: any) => ({
          ...c,
          tags: Array.isArray(c.tags) ? c.tags : (c.tags ? JSON.parse(c.tags) : []),
        }))
        setContacts(normalized)
      } catch (error) {
        console.error('Error fetching contacts:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchContacts()
  }, [session, status, router])

  const filteredContacts = contacts.filter(contact =>
    contact.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.organisation?.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Contacts</h1>
            <p className="text-gray-600">
              Gérez vos contacts et leurs consentements
            </p>
          </div>
          <Button onClick={() => router.push('/contacts/new')}>
            <Plus className="h-4 w-4 mr-2" />
            Nouveau Contact
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Contacts
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{contacts.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Avec Consentement
              </CardTitle>
              <Badge variant="success">✓</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {contacts.filter(c => c.consents.length > 0).length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Abonnés
              </CardTitle>
              <Mail className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {contacts.filter(c => c.subscriptions?.some(s => s.status === 'SUBSCRIBED')).length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Français
              </CardTitle>
              <Badge variant="outline">FR</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {contacts.filter(c => c.language === 'fr').length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Recherche et Filtres</CardTitle>
            <CardDescription>
              Trouvez rapidement vos contacts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher par nom, email ou organisation..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contacts Table */}
        <Card>
          <CardHeader>
            <CardTitle>Liste des Contacts</CardTitle>
            <CardDescription>
              {filteredContacts.length} contact(s) trouvé(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ContactTable contacts={filteredContacts} />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
