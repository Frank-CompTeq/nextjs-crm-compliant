import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
// Role and ConsentMode are now strings instead of enums

const createConsentSchema = z.object({
  contactId: z.string(),
  channel: z.enum(['email', 'sms']),
  mode: z.enum(['EXPRESS', 'IMPLICIT']),
  purpose: z.string(),
  proofJson: z.object({
    ip: z.string().optional(),
    userAgent: z.string().optional(),
    formUrl: z.string().optional(),
    checkboxText: z.string().optional(),
  }),
  obtainedAt: z.string().datetime(),
  expiresAt: z.string().datetime().optional(),
  source: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const contactId = searchParams.get('contactId')
    const channel = searchParams.get('channel')
    const purpose = searchParams.get('purpose')

    const where: any = {}
    
    if (contactId) where.contactId = contactId
    if (channel) where.channel = channel
    if (purpose) where.purpose = { contains: purpose, mode: 'insensitive' }

    const [consents, total] = await Promise.all([
      prisma.consent.findMany({
        where,
        include: {
          contact: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { obtainedAt: 'desc' },
      }),
      prisma.consent.count({ where }),
    ])

    return NextResponse.json({
      consents,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching consents:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Only ADMIN and USER can create consents
    if (session.user.role === 'VIEWER') {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 })
    }

    const body = await request.json()
    const validatedData = createConsentSchema.parse(body)

    // Verify contact exists
    const contact = await prisma.contact.findUnique({
      where: { id: validatedData.contactId },
    })

    if (!contact) {
      return NextResponse.json({ error: 'Contact non trouvé' }, { status: 404 })
    }

    const consent = await prisma.consent.create({
      data: {
        contactId: validatedData.contactId,
        channel: validatedData.channel,
        mode: validatedData.mode,
        purpose: validatedData.purpose,
        proofJson: JSON.stringify(validatedData.proofJson),
        obtainedAt: new Date(validatedData.obtainedAt),
        // expiresAt not available in simplified schema
      },
      include: {
        contact: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return NextResponse.json(consent, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Données invalides', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error creating consent:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}
