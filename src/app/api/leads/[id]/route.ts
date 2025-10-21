import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Role } from '@/types/prisma-enums'

const updateLeadSchema = z.object({
  stageId: z.string().optional(),
  amount: z.number().optional(),
  probability: z.number().min(0).max(100).optional(),
  nextActionAt: z.string().datetime().optional(),
  status: z.enum(['open', 'won', 'lost']).optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Only ADMIN and USER can update leads
    if (session.user.role === Role.VIEWER) {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 })
    }

    const body = await request.json()
    const validatedData = updateLeadSchema.parse(body)

    // Check if lead exists
    const existingLead = await prisma.lead.findUnique({
      where: { id: params.id },
    })

    if (!existingLead) {
      return NextResponse.json({ error: 'Lead non trouvé' }, { status: 404 })
    }

    // If updating stageId, verify the stage exists and belongs to the same pipeline
    if (validatedData.stageId) {
      const stage = await prisma.stage.findUnique({
        where: { id: validatedData.stageId },
        include: { pipeline: true },
      })

      if (!stage) {
        return NextResponse.json({ error: 'Stage non trouvé' }, { status: 404 })
      }

      if (stage.pipelineId !== existingLead.pipelineId) {
        return NextResponse.json(
          { error: 'Le stage doit appartenir au même pipeline' },
          { status: 400 }
        )
      }
    }

    const updatedLead = await prisma.lead.update({
      where: { id: params.id },
      data: {
        ...validatedData,
        nextActionAt: validatedData.nextActionAt ? new Date(validatedData.nextActionAt) : undefined,
      },
      include: {
        contact: true,
        stage: true,
        pipeline: true,
        notes: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    return NextResponse.json(updatedLead)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Données invalides', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error updating lead:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const lead = await prisma.lead.findUnique({
      where: { id: params.id },
      include: {
        contact: true,
        stage: true,
        pipeline: true,
        notes: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!lead) {
      return NextResponse.json({ error: 'Lead non trouvé' }, { status: 404 })
    }

    return NextResponse.json(lead)
  } catch (error) {
    console.error('Error fetching lead:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}
