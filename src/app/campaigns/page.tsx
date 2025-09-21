'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Send, Plus, Play, Pause, Eye } from 'lucide-react'
import { formatDate } from '@/lib/utils'

interface Campaign {
  id: string
  name: string
  status: string
  scheduledAt: Date | null
  sentAt: Date | null
  list: {
    name: string
    subscriptions: Array<{
      status: string
    }>
  }
  messages: Array<{
    id: string
    status: string
  }>
  createdAt: Date
  updatedAt: Date
}

export default function CampaignsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/signin')
      return
    }

    // Simulate API call for campaigns data
    const fetchCampaigns = async () => {
      try {
        // In a real app, this would be an API call
        const mockCampaigns: Campaign[] = [
          {
            id: 'campaign-1',
            name: 'Newsletter Q1 2024',
            status: 'draft',
            scheduledAt: null,
            sentAt: null,
            list: {
              name: 'Newsletter Leads',
              subscriptions: [
                { status: 'SUBSCRIBED' },
                { status: 'SUBSCRIBED' },
                { status: 'SUBSCRIBED' },
              ],
            },
            messages: [],
            createdAt: new Date('2024-01-15'),
            updatedAt: new Date('2024-01-15'),
          },
          {
            id: 'campaign-2',
            name: 'Promotion Produits',
            status: 'done',
            scheduledAt: new Date('2024-01-20T10:00:00Z'),
            sentAt: new Date('2024-01-20T10:05:00Z'),
            list: {
              name: 'Newsletter Leads',
              subscriptions: [
                { status: 'SUBSCRIBED' },
                { status: 'SUBSCRIBED' },
                { status: 'SUBSCRIBED' },
              ],
            },
            messages: [
              { id: 'msg-1', status: 'SENT' },
              { id: 'msg-2', status: 'SENT' },
              { id: 'msg-3', status: 'SENT' },
            ],
            createdAt: new Date('2024-01-18'),
            updatedAt: new Date('2024-01-20'),
          },
        ]
        setCampaigns(mockCampaigns)
      } catch (error) {
        console.error('Error fetching campaigns:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchCampaigns()
  }, [session, status, router])

  const handleSendCampaign = async (campaignId: string) => {
    try {
      // In a real app, this would be an API call
      console.log(`Sending campaign ${campaignId}`)
      
      // Update local state
      setCampaigns(prev => prev.map(campaign => 
        campaign.id === campaignId 
          ? { ...campaign, status: 'sending' }
          : campaign
      ))
    } catch (error) {
      console.error('Error sending campaign:', error)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return <Badge variant="secondary">Brouillon</Badge>
      case 'ready':
        return <Badge variant="warning">Prêt</Badge>
      case 'sending':
        return <Badge variant="warning">Envoi</Badge>
      case 'done':
        return <Badge variant="success">Envoyé</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'draft':
        return <Eye className="h-4 w-4" />
      case 'ready':
        return <Play className="h-4 w-4" />
      case 'sending':
        return <Send className="h-4 w-4" />
      case 'done':
        return <Send className="h-4 w-4" />
      default:
        return <Eye className="h-4 w-4" />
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

  const totalRecipients = campaigns.reduce((sum, campaign) => 
    sum + campaign.list.subscriptions.filter(sub => sub.status === 'SUBSCRIBED').length, 0
  )

  const sentMessages = campaigns.reduce((sum, campaign) => 
    sum + campaign.messages.length, 0
  )

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Campagnes Email</h1>
            <p className="text-gray-600">
              Gérez vos campagnes marketing et suivez leurs performances
            </p>
          </div>
          <Button onClick={() => router.push('/campaigns/new')}>
            <Plus className="h-4 w-4 mr-2" />
            Nouvelle Campagne
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Campagnes
              </CardTitle>
              <Send className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{campaigns.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Destinataires
              </CardTitle>
              <Badge variant="secondary">📧</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalRecipients}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Messages Envoyés
              </CardTitle>
              <Badge variant="success">✓</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{sentMessages}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                En Cours
              </CardTitle>
              <Badge variant="warning">⏳</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {campaigns.filter(c => c.status === 'sending').length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Campaigns List */}
        <div className="space-y-4">
          {campaigns.map((campaign) => (
            <Card key={campaign.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold">{campaign.name}</h3>
                      {getStatusBadge(campaign.status)}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                      <div>
                        <span className="font-medium">Liste:</span> {campaign.list.name}
                      </div>
                      <div>
                        <span className="font-medium">Destinataires:</span> {campaign.list.subscriptions.filter(sub => sub.status === 'SUBSCRIBED').length}
                      </div>
                      <div>
                        <span className="font-medium">Messages:</span> {campaign.messages.length}
                      </div>
                      <div>
                        <span className="font-medium">Créé:</span> {formatDate(campaign.createdAt)}
                      </div>
                      {campaign.scheduledAt && (
                        <div>
                          <span className="font-medium">Programmé:</span> {formatDate(campaign.scheduledAt)}
                        </div>
                      )}
                      {campaign.sentAt && (
                        <div>
                          <span className="font-medium">Envoyé:</span> {formatDate(campaign.sentAt)}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    {campaign.status === 'ready' && (
                      <Button
                        size="sm"
                        onClick={() => handleSendCampaign(campaign.id)}
                        className="flex items-center space-x-1"
                      >
                        <Send className="h-4 w-4" />
                        <span>Envoyer</span>
                      </Button>
                    )}
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/campaigns/${campaign.id}`)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/campaigns/${campaign.id}/edit`)}
                    >
                      Modifier
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {campaigns.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Send className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucune campagne
              </h3>
              <p className="text-gray-600 text-center mb-4">
                Créez votre première campagne email pour commencer votre marketing.
              </p>
              <Button onClick={() => router.push('/campaigns/new')}>
                <Plus className="h-4 w-4 mr-2" />
                Créer une Campagne
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
