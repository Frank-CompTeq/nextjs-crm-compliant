import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { SubscriptionStatus } from '@/types/prisma-enums'

export async function POST(request: NextRequest) {
  try {
    const { subscriptionId } = await request.json()

    if (!subscriptionId) {
      return NextResponse.json(
        { error: 'Subscription ID requis' },
        { status: 400 }
      )
    }

    const subscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: {
        contact: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        list: {
          select: {
            name: true,
          },
        },
      },
    })

    if (!subscription) {
      return NextResponse.json(
        { error: 'Abonnement non trouvé' },
        { status: 404 }
      )
    }

    // Check if already unsubscribed
    if (subscription.status === SubscriptionStatus.UNSUBSCRIBED) {
      return NextResponse.json({
        message: 'Déjà désabonné',
        alreadyUnsubscribed: true,
        subscription,
      })
    }

    // Update subscription status
    const updatedSubscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: SubscriptionStatus.UNSUBSCRIBED,
        unsubAt: new Date(),
        reason: 'One-click unsubscribe',
      },
      include: {
        contact: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        list: {
          select: {
            name: true,
          },
        },
      },
    })

    // Log the unsubscribe event
    console.log('Unsubscribe processed:', {
      subscriptionId,
      email: subscription.contact.email,
      list: subscription.list.name,
      timestamp: new Date().toISOString(),
    })

    return NextResponse.json({
      message: 'Désabonnement réussi',
      subscription: updatedSubscription,
    })
  } catch (error) {
    console.error('Error processing unsubscribe:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}
