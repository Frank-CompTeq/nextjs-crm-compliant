'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Shield, Search, Download, Eye } from 'lucide-react'
import { formatDate } from '@/lib/utils'

interface Consent {
  id: string
  channel: string
  mode: string
  purpose: string
  proofJson: {
    ip?: string
    userAgent?: string
    formUrl?: string
    checkboxText?: string
  }
  obtainedAt: Date
  expiresAt: Date | null
  source: string | null
  contact: {
    email: string
    firstName: string | null
    lastName: string | null
  }
}

export default function ConsentsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [consents, setConsents] = useState<Consent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/signin')
      return
    }

    // Simulate API call for consents data
    const fetchConsents = async () => {
      try {
        // In a real app, this would be an API call
        const mockConsents: Consent[] = [
          {
            id: 'consent-1',
            channel: 'email',
            mode: 'EXPRESS',
            purpose: 'newsletter-leads',
            proofJson: {
              ip: '192.168.1.100',
              userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
              formUrl: 'https://compteq.com/contact',
              checkboxText: 'J\'accepte de recevoir des communications marketing',
            },
            obtainedAt: new Date('2024-01-15T10:00:00Z'),
            expiresAt: null,
            source: 'website',
            contact: {
              email: 'jean.dupont@example.com',
              firstName: 'Jean',
              lastName: 'Dupont',
            },
          },
          {
            id: 'consent-2',
            channel: 'email',
            mode: 'EXPRESS',
            purpose: 'newsletter-leads',
            proofJson: {
              ip: '192.168.1.101',
              userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
              formUrl: 'https://compteq.com/newsletter',
              checkboxText: 'Je souhaite recevoir la newsletter',
            },
            obtainedAt: new Date('2024-01-20T14:30:00Z'),
            expiresAt: null,
            source: 'newsletter',
            contact: {
              email: 'marie.martin@example.com',
              firstName: 'Marie',
              lastName: 'Martin',
            },
          },
          {
            id: 'consent-3',
            channel: 'email',
            mode: 'IMPLICIT',
            purpose: 'product-updates',
            proofJson: {
              ip: '192.168.1.102',
              userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
              formUrl: 'https://compteq.com/products',
              checkboxText: 'Notifications produits',
            },
            obtainedAt: new Date('2024-01-25T09:15:00Z'),
            expiresAt: new Date('2025-01-25T09:15:00Z'),
            source: 'products',
            contact: {
              email: 'john.smith@example.com',
              firstName: 'John',
              lastName: 'Smith',
            },
          },
        ]
        setConsents(mockConsents)
      } catch (error) {
        console.error('Error fetching consents:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchConsents()
  }, [session, status, router])

  const filteredConsents = consents.filter(consent =>
    consent.contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    consent.contact.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    consent.contact.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    consent.purpose.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleExportCSV = async () => {
    try {
      // In a real app, this would be an API call
      const csvData = filteredConsents.map(consent => ({
        'ID': consent.id,
        'Email': consent.contact.email,
        'Nom': `${consent.contact.firstName} ${consent.contact.lastName}`,
        'Canal': consent.channel,
        'Mode': consent.mode,
        'Objectif': consent.purpose,
        'Date Obtenu': formatDate(consent.obtainedAt),
        'Date Expiration': consent.expiresAt ? formatDate(consent.expiresAt) : 'N/A',
        'Source': consent.source || 'N/A',
        'IP': consent.proofJson.ip || 'N/A',
        'URL Formulaire': consent.proofJson.formUrl || 'N/A',
        'Texte Case': consent.proofJson.checkboxText || 'N/A',
      }))

      // Convert to CSV
      const csvContent = [
        Object.keys(csvData[0]).join(','),
        ...csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
      ].join('\n')

      // Download
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `consents-${new Date().toISOString().split('T')[0]}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error exporting CSV:', error)
    }
  }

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

  const expressConsents = consents.filter(c => c.mode === 'EXPRESS').length
  const implicitConsents = consents.filter(c => c.mode === 'IMPLICIT').length
  const emailConsents = consents.filter(c => c.channel === 'email').length

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Consentements</h1>
            <p className="text-gray-600">
              Gérez les consentements conformément à la CASL et Loi 25
            </p>
          </div>
          <Button onClick={handleExportCSV}>
            <Download className="h-4 w-4 mr-2" />
            Exporter CSV
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Consentements
              </CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{consents.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Express
              </CardTitle>
              <Badge variant="success">✓</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{expressConsents}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Implicite
              </CardTitle>
              <Badge variant="warning">⚠</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{implicitConsents}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Email
              </CardTitle>
              <Badge variant="secondary">📧</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{emailConsents}</div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card>
          <CardHeader>
            <CardTitle>Recherche et Filtres</CardTitle>
            <CardDescription>
              Trouvez rapidement les consentements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher par nom, email ou objectif..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Consents Table */}
        <Card>
          <CardHeader>
            <CardTitle>Liste des Consentements</CardTitle>
            <CardDescription>
              {filteredConsents.length} consentement(s) trouvé(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Contact</TableHead>
                  <TableHead>Canal</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Objectif</TableHead>
                  <TableHead>Date Obtenu</TableHead>
                  <TableHead>Expiration</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredConsents.map((consent) => (
                  <TableRow key={consent.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {consent.contact.firstName} {consent.contact.lastName}
                        </div>
                        <div className="text-sm text-gray-600">
                          {consent.contact.email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {consent.channel.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={consent.mode === 'EXPRESS' ? 'success' : 'warning'}>
                        {consent.mode}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {consent.purpose}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {formatDate(consent.obtainedAt)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {consent.expiresAt ? formatDate(consent.expiresAt) : 'Aucune'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {consent.source || 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          // In a real app, this would open a modal with consent details
                          alert(`Consentement détaillé:\n\nIP: ${consent.proofJson.ip}\nUser Agent: ${consent.proofJson.userAgent}\nURL: ${consent.proofJson.formUrl}\nTexte: ${consent.proofJson.checkboxText}`)
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {filteredConsents.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Shield className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun consentement trouvé
              </h3>
              <p className="text-gray-600 text-center">
                Aucun consentement ne correspond à votre recherche.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
