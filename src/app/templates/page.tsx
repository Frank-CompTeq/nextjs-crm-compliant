'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FileText, Plus, Edit, Trash2 } from 'lucide-react'
import { formatDate } from '@/lib/utils'

interface Template {
  id: string
  name: string
  subject: string
  html: string
  text: string
  variables: Record<string, string>
  createdAt: Date
  updatedAt: Date
}

export default function TemplatesPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [templates, setTemplates] = useState<Template[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/signin')
      return
    }

    // Simulate API call for templates data
    const fetchTemplates = async () => {
      try {
        // In a real app, this would be an API call
        const mockTemplates: Template[] = [
          {
            id: 'template-1',
            name: 'Bienvenue Newsletter',
            subject: 'Bienvenue chez CompTeq - {{firstName}}',
            html: '<html><body><h1>Bonjour {{firstName}},</h1><p>Bienvenue dans notre communauté !</p></body></html>',
            text: 'Bonjour {{firstName}},\n\nBienvenue dans notre communauté !',
            variables: { firstName: 'string', unsubscribeUrl: 'string' },
            createdAt: new Date('2024-01-15'),
            updatedAt: new Date('2024-01-15'),
          },
          {
            id: 'template-2',
            name: 'Promotion Q1',
            subject: 'Offre spéciale - {{firstName}}',
            html: '<html><body><h1>Offre spéciale pour {{firstName}}</h1><p>Découvrez nos nouveaux produits !</p></body></html>',
            text: 'Offre spéciale pour {{firstName}},\n\nDécouvrez nos nouveaux produits !',
            variables: { firstName: 'string', productName: 'string' },
            createdAt: new Date('2024-01-20'),
            updatedAt: new Date('2024-01-20'),
          },
        ]
        setTemplates(mockTemplates)
      } catch (error) {
        console.error('Error fetching templates:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTemplates()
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Templates Email</h1>
            <p className="text-gray-600">
              Gérez vos modèles d'emails pour les campagnes
            </p>
          </div>
          <Button onClick={() => router.push('/templates/new')}>
            <Plus className="h-4 w-4 mr-2" />
            Nouveau Template
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Templates
              </CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{templates.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Variables Disponibles
              </CardTitle>
              <Badge variant="secondary">+</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {new Set(templates.flatMap(t => Object.keys(t.variables))).size}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Dernière Mise à Jour
              </CardTitle>
              <Badge variant="outline">📅</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-sm">
                {templates.length > 0 ? formatDate(templates[0].updatedAt) : 'N/A'}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Templates Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <Card key={template.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{template.name}</CardTitle>
                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="outline">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <CardDescription>
                  {template.subject}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Variables:</label>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Object.keys(template.variables).map((variable) => (
                        <Badge key={variable} variant="outline" className="text-xs">
                          {`{{${variable}}}`}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  <div className="text-sm text-gray-600">
                    <p>Créé: {formatDate(template.createdAt)}</p>
                    <p>Modifié: {formatDate(template.updatedAt)}</p>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => router.push(`/templates/${template.id}`)}
                      className="flex-1"
                    >
                      Prévisualiser
                    </Button>
                    <Button 
                      size="sm" 
                      onClick={() => router.push(`/campaigns/new?template=${template.id}`)}
                      className="flex-1"
                    >
                      Utiliser
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {templates.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun template
              </h3>
              <p className="text-gray-600 text-center mb-4">
                Créez votre premier template email pour commencer vos campagnes.
              </p>
              <Button onClick={() => router.push('/templates/new')}>
                <Plus className="h-4 w-4 mr-2" />
                Créer un Template
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
