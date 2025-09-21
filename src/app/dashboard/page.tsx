'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, Target, Send, Shield, TrendingUp, Clock } from 'lucide-react'
import { formatDateTime } from '@/lib/utils'

interface DashboardStats {
  totalContacts: number
  totalLeads: number
  activeCampaigns: number
  totalConsents: number
  overdueActions: number
  recentActivity: Array<{
    id: string
    type: string
    description: string
    timestamp: Date
  }>
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/signin')
      return
    }

    const fetchStats = async () => {
      try {
        const res = await fetch('/api/dashboard')
        if (!res.ok) throw new Error('Erreur API dashboard')
        const data = await res.json()
        setStats(data)
      } catch (error) {
        console.error('Error fetching dashboard stats:', error)
        setStats({
          totalContacts: 0,
          totalLeads: 0,
          activeCampaigns: 0,
          totalConsents: 0,
          overdueActions: 0,
          recentActivity: [],
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchStats()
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

  const statCards = [
    {
      title: 'Contacts',
      value: stats?.totalContacts || 0,
      icon: Users,
      description: 'Total des contacts',
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Leads Actifs',
      value: stats?.totalLeads || 0,
      icon: Target,
      description: 'Leads en cours',
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: 'Campagnes',
      value: stats?.activeCampaigns || 0,
      icon: Send,
      description: 'Campagnes actives',
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      title: 'Consentements',
      value: stats?.totalConsents || 0,
      icon: Shield,
      description: 'Consentements valides',
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
    {
      title: 'Actions en Retard',
      value: stats?.overdueActions || 0,
      icon: Clock,
      description: 'Actions à traiter',
      color: 'text-red-600',
      bgColor: 'bg-red-100',
    },
  ]

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Bonjour, {session.user?.name} !
          </h1>
          <p className="text-gray-600">
            Voici un aperçu de votre CRM CompTeq.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {statCards.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Activité Récente</CardTitle>
              <CardDescription>
                Dernières actions dans votre CRM
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats?.recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <Badge variant="secondary">
                        {activity.type}
                      </Badge>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900">
                        {activity.description}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDateTime(activity.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Actions Rapides</CardTitle>
              <CardDescription>
                Accès rapide aux fonctionnalités principales
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => router.push('/contacts')}
                  className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <Users className="h-6 w-6 text-blue-600 mb-2" />
                  <div className="font-medium">Contacts</div>
                  <div className="text-sm text-gray-500">Gérer les contacts</div>
                </button>
                <button
                  onClick={() => router.push('/leads')}
                  className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <Target className="h-6 w-6 text-green-600 mb-2" />
                  <div className="font-medium">Leads</div>
                  <div className="text-sm text-gray-500">Pipeline des ventes</div>
                </button>
                <button
                  onClick={() => router.push('/campaigns')}
                  className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <Send className="h-6 w-6 text-purple-600 mb-2" />
                  <div className="font-medium">Campagnes</div>
                  <div className="text-sm text-gray-500">Emails marketing</div>
                </button>
                <button
                  onClick={() => router.push('/consents')}
                  className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <Shield className="h-6 w-6 text-orange-600 mb-2" />
                  <div className="font-medium">Consentements</div>
                  <div className="text-sm text-gray-500">Conformité CASL</div>
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
