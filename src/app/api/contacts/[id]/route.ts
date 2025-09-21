import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const updateSchema = z.object({
  email: z.string().email().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  language: z.enum(['fr', 'en']).optional(),
  country: z.string().optional(),
  province: z.string().optional(),
  source: z.string().optional(),
  organisationId: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const id = params.id
    const contact = await prisma.contact.findUnique({
      where: { id },
      include: {
        organisation: true,
        consents: true,
        notes: true,
      },
    })

    if (!contact) {
      return NextResponse.json({ error: 'Contact introuvable' }, { status: 404 })
    }

    const tagsArray = contact.tags ? JSON.parse(contact.tags) : []
    return NextResponse.json({ ...contact, tags: tagsArray })
  } catch (error) {
    console.error('Error fetching contact by id:', error)
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    if (session.user.role === 'VIEWER') {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 })
    }

    const id = params.id
    const body = await request.json()
    const { tags, email, firstName, lastName, phone, language, country, province, source, organisationId } = updateSchema.parse(body)

    const updated = await prisma.contact.update({
      where: { id },
      data: {
        ...(email ? { email } : {}),
        ...(firstName !== undefined ? { firstName } : {}),
        ...(lastName !== undefined ? { lastName } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(language !== undefined ? { language } : {}),
        ...(country !== undefined ? { country } : {}),
        ...(province !== undefined ? { province } : {}),
        ...(source !== undefined ? { source } : {}),
        ...(organisationId !== undefined ? { organisationId: organisationId ?? null } : {}),
        ...(tags ? { tags: JSON.stringify(tags) } : {}),
      },
      include: {
        organisation: true,
        consents: true,
        notes: true,
      },
    })

    const tagsArray = updated.tags ? JSON.parse(updated.tags) : []
    return NextResponse.json({ ...updated, tags: tagsArray })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Données invalides', details: error.errors }, { status: 400 })
    }
    console.error('Error updating contact:', error)
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    if (session.user.role === 'VIEWER') {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 })
    }

    const id = params.id

    await prisma.$transaction([
      prisma.consent.deleteMany({ where: { contactId: id } }),
      prisma.note.deleteMany({ where: { contactId: id } }),
      prisma.lead.updateMany({ where: { contactId: id }, data: { contactId: null } }),
      prisma.contact.delete({ where: { id } }),
    ])

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error deleting contact:', error)
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 })
  }
}


