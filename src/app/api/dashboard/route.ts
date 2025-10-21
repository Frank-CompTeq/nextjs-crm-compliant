import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const [totalContacts, totalLeads, activeCampaigns, totalConsents, overdueActions] = await Promise.all([
      prisma.contact.count(),
      prisma.lead.count(),
      prisma.campaign.count({ where: { status: { in: ['ACTIVE', 'draft', 'ready', 'sending'] as any } } }),
      prisma.consent.count(),
      prisma.lead.count({ where: { nextActionAt: { lt: new Date() } } }).catch(() => 0),
    ])

    // Recent activity: approximate from latest contacts/consents
    const [recentContacts, recentConsents] = await Promise.all([
      prisma.contact.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
      prisma.consent.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { contact: true } }),
    ])

    const recentActivity = [
      ...recentContacts.map((c: any) => ({
        id: `contact-${c.id}`,
        type: 'contact',
        description: `Nouveau contact: ${c.firstName || ''} ${c.lastName || ''}`.trim() || `Nouveau contact: ${c.email}`,
        timestamp: c.createdAt,
      })),
      ...recentConsents.map((co: any) => ({
        id: `consent-${co.id}`,
        type: 'consent',
        description: `Consentement ${co.mode} pour ${co.contact?.email || ''}`,
        timestamp: co.createdAt,
      })),
    ].sort((a, b) => (new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())).slice(0, 6)

    return NextResponse.json({
      totalContacts,
      totalLeads,
      activeCampaigns,
      totalConsents,
      overdueActions,
      recentActivity,
    })
  } catch (error) {
    console.error('Error building dashboard:', error)
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 })
  }
}



