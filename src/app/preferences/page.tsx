'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Shield, Mail, Bell, Globe } from 'lucide-react'

interface Contact {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  language: string | null
  subscriptions: Array<{
    id: string
    status: string
    list: {
      name: string
      description: string | null
    }
  }>
  consents: Array<{
    id: string
    channel: string
    purpose: string
    mode: string
    obtainedAt: string
  }>
}

export default function PreferencesPage() {
  const [contact, setContact] = useState<Contact | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [email, setEmail] = useState('')

  useEffect(() => {
    // In a real app, you would get the contact info from URL params or session
    // For demo purposes, we'll use a mock contact
    const fetchContact = async () => {
      try {
        // Simulate API call
        setTimeout(() => {
          setContact({
            id: 'contact-1',
            email: 'jean.dupont@example.com',
            firstName: 'Jean',
            lastName: 'Dupont',
            language: 'fr',
            subscriptions: [
              {
                id: 'sub-1',
                status: 'SUBSCRIBED',
                list: {
                  name: 'Newsletter Leads',
                  description: 'Recevoir notre newsletter et des informations sur nos produits',
                },
              },
              {
                id: 'sub-2',
                status: 'SUBSCRIBED',
                list: {
                  name: 'Notifications Produits',
                  description: 'Recevoir des notifications sur les nouveaux produits',
                },
              },
            ],
            consents: [
              {
                id: 'consent-1',
                channel: 'email',
                purpose: 'newsletter-leads',
                mode: 'EXPRESS',
                obtainedAt: '2024-01-15T10:00:00Z',
              },
            ],
          })
          setIsLoading(false)
        }, 1000)
      } catch (error) {
        console.error('Error fetching contact:', error)
        setIsLoading(false)
      }
    }

    fetchContact()
  }, [])

  const handleSubscriptionToggle = async (subscriptionId: string, newStatus: string) => {
    try {
      // In a real app, this would be an API call
      console.log(`Updating subscription ${subscriptionId} to ${newStatus}`)
      
      // Update local state
      setContact(prev => {
        if (!prev) return prev
        return {
          ...prev,
          subscriptions: prev.subscriptions.map(sub =>
            sub.id === subscriptionId ? { ...sub, status: newStatus } : sub
          ),
        }
      })
    } catch (error) {
      console.error('Error updating subscription:', error)
    }
  }

  const formatDate = (dateString: string) => {
    return new Intl.DateTimeFormat('fr-CA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateString))
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg">Chargement de vos préférences...</div>
      </div>
    )
  }

  if (!contact) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <p>Contact non trouvé</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">
            Centre de Préférences
          </h1>
          <p className="mt-2 text-gray-600">
            Gérez vos préférences de communication CompTeq
          </p>
        </div>

        {/* Contact Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Globe className="h-5 w-5 mr-2" />
              Informations de Contact
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Nom</label>
                <p className="text-lg">{contact.firstName} {contact.lastName}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Email</label>
                <p className="text-lg">{contact.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Langue</label>
                <p className="text-lg">
                  <Badge variant="outline">
                    {contact.language?.toUpperCase() || 'N/A'}
                  </Badge>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Subscriptions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Mail className="h-5 w-5 mr-2" />
              Abonnements Email
            </CardTitle>
            <CardDescription>
              Choisissez les types d'emails que vous souhaitez recevoir
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {contact.subscriptions.map((subscription) => (
                <div key={subscription.id} className="flex items-start space-x-4 p-4 border rounded-lg">
                  <Checkbox
                    checked={subscription.status === 'SUBSCRIBED'}
                    onCheckedChange={(checked) => {
                      handleSubscriptionToggle(
                        subscription.id,
                        checked ? 'SUBSCRIBED' : 'UNSUBSCRIBED'
                      )
                    }}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium text-gray-900">
                        {subscription.list.name}
                      </h3>
                      <Badge 
                        variant={subscription.status === 'SUBSCRIBED' ? 'success' : 'secondary'}
                      >
                        {subscription.status === 'SUBSCRIBED' ? 'Abonné' : 'Désabonné'}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">
                      {subscription.list.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Consents */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Shield className="h-5 w-5 mr-2" />
              Consentements
            </CardTitle>
            <CardDescription>
              Historique de vos consentements conformément à la CASL et Loi 25
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {contact.consents.map((consent) => (
                <div key={consent.id} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-900">
                      {consent.channel.toUpperCase()} - {consent.purpose}
                    </h3>
                    <Badge 
                      variant={consent.mode === 'EXPRESS' ? 'success' : 'warning'}
                    >
                      {consent.mode}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600">
                    Consentement obtenu le {formatDate(consent.obtainedAt)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Legal Notice */}
        <Card>
          <CardHeader>
            <CardTitle>Conformité Légale</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-gray-600 space-y-2">
              <p>
                <strong>Loi canadienne anti-pourriels (CASL):</strong> Vos consentements 
                sont enregistrés conformément aux exigences de la CASL. Vous pouvez 
                vous désabonner à tout moment.
              </p>
              <p>
                <strong>Loi 25 du Québec:</strong> Vos données personnelles sont 
                protégées conformément à la Loi 25. Vous avez le droit d'accès, 
                de rectification et de suppression de vos données.
              </p>
              <p>
                Pour toute question concernant vos données personnelles, contactez-nous 
                à privacy@compteq.com
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-center space-x-4">
          <Button variant="outline" onClick={() => window.location.href = '/'}>
            Retour à l'accueil
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            Imprimer mes préférences
          </Button>
        </div>
      </div>
    </div>
  )
}
