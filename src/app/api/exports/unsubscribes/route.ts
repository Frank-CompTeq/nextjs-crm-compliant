import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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

    // For now, return empty data since subscriptions don't exist in simplified schema
    // This would be implemented when adding the full subscription system
    
    const data: any[] = []

    if (format === 'json') {
      return NextResponse.json({
        data,
        exportedAt: new Date().toISOString(),
        total: 0,
      })
    }

    // Return CSV
    const csvHeader = 'Email,Date Désabonnement,Raison\n'
    const csvData = data.map(item => 
      `${item.email},${item.unsubscribedAt},${item.reason}`
    ).join('\n')
    
    const csv = csvHeader + csvData

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="unsubscribes-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    })
  } catch (error) {
    console.error('Error exporting unsubscribes:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}