import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { MessageStatus, SubscriptionStatus } from '@/types/prisma-enums'

interface SESNotification {
  Message: string
}

interface SESMessage {
  mail: {
    messageId: string
    timestamp: string
    source: string
    destination: string[]
  }
  eventType: string
  timestamp: string
  bounce?: {
    bounceType: string
    bounceSubType: string
    bouncedRecipients: Array<{
      emailAddress: string
      action: string
      status: string
    }>
  }
  complaint?: {
    complainedRecipients: Array<{
      emailAddress: string
    }>
    complaintFeedbackType?: string
  }
  open?: {
    ipAddress: string
    userAgent: string
    timestamp: string
  }
  click?: {
    ipAddress: string
    userAgent: string
    link: string
    timestamp: string
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: SESNotification = await request.json()
    
    // Parse the SES message
    const sesMessage: SESMessage = JSON.parse(body.Message)
    
    console.log('SES Webhook received:', {
      eventType: sesMessage.eventType,
      messageId: sesMessage.mail.messageId,
      timestamp: sesMessage.timestamp,
    })

    // Find the message by provider message ID
    const message = await prisma.message.findFirst({
      where: {
        providerMsgId: sesMessage.mail.messageId,
      },
      include: {
        contact: true,
      },
    })

    if (!message) {
      console.warn(`Message not found for providerMsgId: ${sesMessage.mail.messageId}`)
      return NextResponse.json({ message: 'Message not found' }, { status: 404 })
    }

    // Process different event types
    switch (sesMessage.eventType) {
      case 'delivery':
        await handleDelivery(message.id, sesMessage)
        break
        
      case 'open':
        await handleOpen(message.id, sesMessage)
        break
        
      case 'click':
        await handleClick(message.id, sesMessage)
        break
        
      case 'bounce':
        await handleBounce(message.id, sesMessage)
        break
        
      case 'complaint':
        await handleComplaint(message.id, sesMessage)
        break
        
      default:
        console.log(`Unhandled event type: ${sesMessage.eventType}`)
    }

    return NextResponse.json({ message: 'Webhook processed successfully' })
  } catch (error) {
    console.error('Error processing SES webhook:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleDelivery(messageId: string, sesMessage: SESMessage) {
  await prisma.message.update({
    where: { id: messageId },
    data: { status: MessageStatus.DELIVERED },
  })

  await prisma.event.create({
    data: {
      messageId,
      type: 'delivery',
      metaJson: {
        timestamp: sesMessage.timestamp,
        source: sesMessage.mail.source,
      },
      occurredAt: new Date(sesMessage.timestamp),
    },
  })
}

async function handleOpen(messageId: string, sesMessage: SESMessage) {
  await prisma.message.update({
    where: { id: messageId },
    data: { status: MessageStatus.OPEN },
  })

  await prisma.event.create({
    data: {
      messageId,
      type: 'open',
      metaJson: {
        timestamp: sesMessage.timestamp,
        ipAddress: sesMessage.open?.ipAddress,
        userAgent: sesMessage.open?.userAgent,
      },
      occurredAt: new Date(sesMessage.timestamp),
    },
  })
}

async function handleClick(messageId: string, sesMessage: SESMessage) {
  await prisma.message.update({
    where: { id: messageId },
    data: { status: MessageStatus.CLICK },
  })

  await prisma.event.create({
    data: {
      messageId,
      type: 'click',
      metaJson: {
        timestamp: sesMessage.timestamp,
        ipAddress: sesMessage.click?.ipAddress,
        userAgent: sesMessage.click?.userAgent,
        link: sesMessage.click?.link,
      },
      occurredAt: new Date(sesMessage.timestamp),
    },
  })
}

async function handleBounce(messageId: string, sesMessage: SESMessage) {
  await prisma.message.update({
    where: { id: messageId },
    data: { status: MessageStatus.BOUNCE },
  })

  await prisma.event.create({
    data: {
      messageId,
      type: 'bounce',
      metaJson: {
        timestamp: sesMessage.timestamp,
        bounceType: sesMessage.bounce?.bounceType,
        bounceSubType: sesMessage.bounce?.bounceSubType,
        bouncedRecipients: sesMessage.bounce?.bouncedRecipients,
      },
      occurredAt: new Date(sesMessage.timestamp),
    },
  })

  // Suppress subscriptions for bounced emails
  if (sesMessage.bounce?.bouncedRecipients) {
    for (const recipient of sesMessage.bounce.bouncedRecipients) {
      await prisma.subscription.updateMany({
        where: {
          contact: { email: recipient.emailAddress },
          status: SubscriptionStatus.SUBSCRIBED,
        },
        data: {
          status: SubscriptionStatus.SUPPRESSED,
          reason: `Bounce: ${sesMessage.bounce?.bounceType} - ${sesMessage.bounce?.bounceSubType}`,
        },
      })
    }
  }
}

async function handleComplaint(messageId: string, sesMessage: SESMessage) {
  await prisma.message.update({
    where: { id: messageId },
    data: { status: MessageStatus.COMPLAINT },
  })

  await prisma.event.create({
    data: {
      messageId,
      type: 'complaint',
      metaJson: {
        timestamp: sesMessage.timestamp,
        complainedRecipients: sesMessage.complaint?.complainedRecipients,
        complaintFeedbackType: sesMessage.complaint?.complaintFeedbackType,
      },
      occurredAt: new Date(sesMessage.timestamp),
    },
  })

  // Suppress subscriptions for complained emails
  if (sesMessage.complaint?.complainedRecipients) {
    for (const recipient of sesMessage.complaint.complainedRecipients) {
      await prisma.subscription.updateMany({
        where: {
          contact: { email: recipient.emailAddress },
          status: SubscriptionStatus.SUBSCRIBED,
        },
        data: {
          status: SubscriptionStatus.SUPPRESSED,
          reason: `Complaint: ${sesMessage.complaint?.complaintFeedbackType || 'Spam complaint'}`,
        },
      })
    }
  }
}
