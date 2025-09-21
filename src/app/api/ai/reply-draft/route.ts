import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
// Role types are now strings instead of enum

interface AIResponse {
  draft: string
  report: {
    confidence: number
    suggestions: string[]
    reasoning: string
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Only ADMIN and USER can use AI features
    if (session.user.role === 'VIEWER') {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 })
    }

    const { threadId, context } = await request.json()

    if (!threadId) {
      return NextResponse.json(
        { error: 'Thread ID requis' },
        { status: 400 }
      )
    }

    // For now, return a simple response since we don't have threads in simplified schema
    // This would be implemented when adding the full messaging system

    // Generate a simple draft for now
    const aiResponse = await callAIService({
      threadId,
      additionalContext: context || '',
    })

    return NextResponse.json({
      message: 'Brouillon généré avec succès',
      draft: aiResponse.draft,
      report: aiResponse.report,
    })
  } catch (error) {
    console.error('Error generating AI reply draft:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}

async function callAIService(context: any): Promise<AIResponse> {
  const aiEndpointUrl = process.env.AI_ENDPOINT_URL
  const aiApiKey = process.env.AI_API_KEY

  if (!aiEndpointUrl) {
    // Fallback: generate a simple draft if AI service is not configured
    return generateFallbackDraft(context)
  }

  try {
    const response = await fetch(aiEndpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${aiApiKey}`,
      },
      body: JSON.stringify({
        prompt: `Génère une réponse professionnelle en français pour ce thread de conversation. 
                Contact: ${context.contact.firstName} ${context.contact.lastName} (${context.contact.email})
                Messages précédents: ${JSON.stringify(context.messages)}
                Contexte additionnel: ${context.additionalContext}`,
        max_tokens: 500,
        temperature: 0.7,
      }),
    })

    if (!response.ok) {
      throw new Error(`AI service responded with status: ${response.status}`)
    }

    const aiResult = await response.json()
    
    return {
      draft: aiResult.draft || aiResult.text || aiResult.response || 'Réponse générée par IA',
      report: aiResult.report || {
        confidence: 0.8,
        suggestions: ['Vérifiez le ton', 'Adaptez selon le contexte'],
        reasoning: 'Réponse générée par le service IA externe',
      },
    }
  } catch (error) {
    console.error('Error calling AI service:', error)
    // Fallback to simple draft
    return generateFallbackDraft(context)
  }
}

function generateFallbackDraft(context: any): AIResponse {
  const contactName =
    typeof context === 'object' && context && context.contact && context.contact.firstName
      ? context.contact.firstName
      : 'Cher client'
  
  return {
    draft: `Bonjour ${contactName},

Merci pour votre message. Nous avons bien reçu votre demande et nous vous répondrons dans les plus brefs délais.

Si vous avez des questions urgentes, n'hésitez pas à nous contacter directement.

Cordialement,
L'équipe CompTeq`,
    report: {
      confidence: 0.6,
      suggestions: [
        'Personnalisez selon le contexte spécifique',
        'Ajoutez des détails sur le sujet traité',
        'Vérifiez les informations de contact',
      ],
      reasoning: 'Brouillon généré par le système de fallback - service IA non disponible',
    },
  }
}
