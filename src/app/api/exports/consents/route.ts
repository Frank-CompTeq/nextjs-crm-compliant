import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
// Role is now a string instead of enum
import Papa from 'papaparse'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Only ADMIN can export data
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Permissions insuffisantes' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const format = searchParams.get('format') || 'csv'
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Build date filter
    const dateFilter: any = {}
    if (startDate) {
      dateFilter.gte = new Date(startDate)
    }
    if (endDate) {
      dateFilter.lte = new Date(endDate)
    }

    const where = Object.keys(dateFilter).length > 0 ? { obtainedAt: dateFilter } : {}

    const consents = await prisma.consent.findMany({
      where,
      include: {
        contact: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            language: true,
            country: true,
            province: true,
          },
        },
      },
      orderBy: { obtainedAt: 'desc' },
    })

    // Prepare data for export
    const exportData = consents.map((consent: any) => ({
      'ID Consentement': consent.id,
      'Email Contact': consent.contact.email,
      'Prénom': consent.contact.firstName || '',
      'Nom': consent.contact.lastName || '',
      'Langue': consent.contact.language || '',
      'Pays': consent.contact.country || '',
      'Province': consent.contact.province || '',
      'Canal': consent.channel,
      'Mode': consent.mode,
      'Objectif': consent.purpose,
      'Date Obtenu': consent.obtainedAt.toISOString(),
      'Date Expiration': '', // expiresAt not available in simplified schema
      'Source': '', // source not available in simplified schema
      'IP': (consent.proofJson as any)?.ip || '',
      'User Agent': (consent.proofJson as any)?.userAgent || '',
      'URL Formulaire': (consent.proofJson as any)?.formUrl || '',
      'Texte Case': (consent.proofJson as any)?.checkboxText || '',
      'Date Création': consent.createdAt.toISOString(),
    }))

    if (format === 'csv') {
      const csv = Papa.unparse(exportData)
      
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="consents-${new Date().toISOString().split('T')[0]}.csv"`,
        },
      })
    }

    return NextResponse.json({
      consents: exportData,
      total: exportData.length,
      exportedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error exporting consents:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}
