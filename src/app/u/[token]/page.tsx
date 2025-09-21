'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { verifyUnsubscribeToken } from '@/lib/utils'

export default function UnsubscribePage() {
  const params = useParams()
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'already-unsubscribed'>('loading')
  const [message, setMessage] = useState('')
  const token = params.token as string

  useEffect(() => {
    const processUnsubscribe = async () => {
      try {
        // Verify token
        const decoded = verifyUnsubscribeToken(token)
        if (!decoded) {
          setStatus('error')
          setMessage('Token invalide ou expiré')
          return
        }

        // Call API to unsubscribe
        const response = await fetch('/api/subscriptions/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscriptionId: decoded.subscriptionId }),
        })

        const data = await response.json()

        if (response.ok) {
          if (data.alreadyUnsubscribed) {
            setStatus('already-unsubscribed')
            setMessage('Vous êtes déjà désabonné')
          } else {
            setStatus('success')
            setMessage('Vous avez été désabonné avec succès')
          }
        } else {
          setStatus('error')
          setMessage(data.error || 'Erreur lors du désabonnement')
        }
      } catch (error) {
        console.error('Unsubscribe error:', error)
        setStatus('error')
        setMessage('Une erreur est survenue')
      }
    }

    if (token) {
      processUnsubscribe()
    }
  }, [token])

  const getStatusIcon = () => {
    switch (status) {
      case 'loading':
        return <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      case 'success':
        return <CheckCircle className="h-8 w-8 text-green-600" />
      case 'already-unsubscribed':
        return <CheckCircle className="h-8 w-8 text-yellow-600" />
      case 'error':
        return <XCircle className="h-8 w-8 text-red-600" />
      default:
        return null
    }
  }

  const getStatusBadge = () => {
    switch (status) {
      case 'success':
        return <Badge variant="success">Désabonné</Badge>
      case 'already-unsubscribed':
        return <Badge variant="warning">Déjà désabonné</Badge>
      case 'error':
        return <Badge variant="destructive">Erreur</Badge>
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            {getStatusIcon()}
          </div>
          <CardTitle className="text-2xl font-bold">
            CompTeq CRM
          </CardTitle>
          <CardDescription>
            Gestion de votre abonnement
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center">
            <p className="text-lg font-medium mb-2">{message}</p>
            {getStatusBadge()}
          </div>
          
          <div className="text-sm text-gray-600 space-y-2">
            <p>Vous ne recevrez plus d'emails marketing de notre part.</p>
            <p>Vous pouvez toujours nous contacter directement si nécessaire.</p>
          </div>

          <div className="flex flex-col space-y-2">
            <Button
              variant="outline"
              onClick={() => router.push('/preferences')}
              className="w-full"
            >
              Gérer mes préférences
            </Button>
            <Button
              variant="ghost"
              onClick={() => router.push('/')}
              className="w-full"
            >
              Retour à l'accueil
            </Button>
          </div>

          <div className="text-xs text-gray-500 text-center">
            <p>Conformément à la Loi canadienne anti-pourriels (CASL) et la Loi 25 du Québec</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
