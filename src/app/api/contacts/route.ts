import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
// Role is now a string instead of enum

const createContactSchema = z.object({
  email: z.string().email(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  language: z.enum(['fr', 'en']).optional(),
  country: z.string().optional(),
  province: z.string().optional(),
  source: z.string().optional(),
  tags: z.array(z.string()).default([]),
  organisationId: z.string().optional(),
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
    const search = searchParams.get('search') || ''

    const where = search ? {
      OR: [
        { firstName: { contains: search, mode: 'insensitive' as const } },
        { lastName: { contains: search, mode: 'insensitive' as const } },
        { email: { contains: search, mode: 'insensitive' as const } },
        { organisation: { name: { contains: search, mode: 'insensitive' as const } } },
      ],
    } : {}

    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        include: {
          organisation: true,
          consents: {
            select: {
              id: true,
              channel: true,
              purpose: true,
              mode: true,
              obtainedAt: true,
            },
          },
          notes: true,
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.contact.count({ where }),
    ])

    return NextResponse.json({
      contacts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching contacts:', error)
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

    // Only ADMIN and USER can create contacts
    if (session.user.role === 'VIEWER') {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 })
    }

    const body = await request.json()
    const validatedData = createContactSchema.parse(body)

    // Check if contact already exists
    const existingContact = await prisma.contact.findUnique({
      where: { email: validatedData.email },
    })

    if (existingContact) {
      return NextResponse.json(
        { error: 'Un contact avec cet email existe déjà' },
        { status: 409 }
      )
    }

    const contact = await prisma.contact.create({
      data: {
        ...validatedData,
        tags: JSON.stringify(validatedData.tags),
      },
      include: {
        organisation: true,
        consents: true,
        notes: true,
      },
    })

    return NextResponse.json(contact, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Données invalides', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error creating contact:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}
