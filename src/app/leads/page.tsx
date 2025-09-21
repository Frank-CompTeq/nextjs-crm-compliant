'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  DndContext, 
  DragEndEvent, 
  DragOverlay, 
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { 
  SortableContext, 
  verticalListSortingStrategy 
} from '@dnd-kit/sortable'
import { 
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Clock, DollarSign, User, Calendar } from 'lucide-react'
import { formatCurrency, formatDate, isOverdue } from '@/lib/utils'

interface Lead {
  id: string
  contact: {
    firstName: string | null
    lastName: string | null
    email: string
  }
  amount: number | null
  probability: number | null
  nextActionAt: Date | null
  status: string | null
  stage: {
    id: string
    name: string
    order: number
  }
}

interface Stage {
  id: string
  name: string
  order: number
  leads: Lead[]
}

function LeadCard({ lead }: { lead: Lead }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: lead.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`cursor-grab active:cursor-grabbing ${isDragging ? 'opacity-50' : ''}`}
    >
      <CardContent className="p-4">
        <div className="space-y-2">
          <div className="font-medium">
            {lead.contact.firstName} {lead.contact.lastName}
          </div>
          <div className="text-sm text-gray-600">
            {lead.contact.email}
          </div>
          
          {lead.amount && (
            <div className="flex items-center text-sm">
              <DollarSign className="h-4 w-4 mr-1" />
              {formatCurrency(lead.amount)}
            </div>
          )}
          
          {lead.probability && (
            <div className="flex items-center text-sm">
              <span className="mr-1">Probabilité:</span>
              <Badge variant={lead.probability >= 70 ? 'success' : lead.probability >= 40 ? 'warning' : 'secondary'}>
                {lead.probability}%
              </Badge>
            </div>
          )}
          
          {lead.nextActionAt && (
            <div className={`flex items-center text-sm ${isOverdue(lead.nextActionAt) ? 'text-red-600' : ''}`}>
              <Clock className="h-4 w-4 mr-1" />
              {formatDate(lead.nextActionAt)}
              {isOverdue(lead.nextActionAt) && (
                <Badge variant="destructive" className="ml-2">
                  En retard
                </Badge>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function StageColumn({ stage }: { stage: Stage }) {
  return (
    <div className="flex flex-col h-full">
      <Card className="mb-4">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between">
            <span>{stage.name}</span>
            <Badge variant="secondary">
              {stage.leads.length}
            </Badge>
          </CardTitle>
        </CardHeader>
      </Card>
      
      <div className="flex-1 space-y-3 overflow-y-auto">
        <SortableContext items={stage.leads.map(lead => lead.id)} strategy={verticalListSortingStrategy}>
          {stage.leads.map((lead) => (
            <LeadCard key={lead.id} lead={lead} />
          ))}
        </SortableContext>
      </div>
    </div>
  )
}

export default function LeadsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stages, setStages] = useState<Stage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)
  
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  )

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/auth/signin')
      return
    }

    // Simulate API call for leads data
    const fetchLeads = async () => {
      try {
        // In a real app, this would be an API call
        const mockStages: Stage[] = [
          {
            id: 'stage-1',
            name: 'Prospect',
            order: 1,
            leads: [
              {
                id: 'lead-1',
                contact: { firstName: 'Jean', lastName: 'Dupont', email: 'jean.dupont@example.com' },
                amount: 25000,
                probability: 20,
                nextActionAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
                status: 'open',
                stage: { id: 'stage-1', name: 'Prospect', order: 1 },
              },
            ],
          },
          {
            id: 'stage-2',
            name: 'Qualifié',
            order: 2,
            leads: [
              {
                id: 'lead-2',
                contact: { firstName: 'Marie', lastName: 'Martin', email: 'marie.martin@example.com' },
                amount: 15000,
                probability: 50,
                nextActionAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // Yesterday
                status: 'open',
                stage: { id: 'stage-2', name: 'Qualifié', order: 2 },
              },
            ],
          },
          {
            id: 'stage-3',
            name: 'Proposition',
            order: 3,
            leads: [
              {
                id: 'lead-3',
                contact: { firstName: 'John', lastName: 'Smith', email: 'john.smith@example.com' },
                amount: 45000,
                probability: 75,
                nextActionAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
                status: 'open',
                stage: { id: 'stage-3', name: 'Proposition', order: 3 },
              },
            ],
          },
          {
            id: 'stage-4',
            name: 'Gagné',
            order: 4,
            leads: [],
          },
          {
            id: 'stage-5',
            name: 'Perdu',
            order: 5,
            leads: [],
          },
        ]
        setStages(mockStages)
      } catch (error) {
        console.error('Error fetching leads:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchLeads()
  }, [session, status, router])

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    
    if (!over) {
      setActiveId(null)
      return
    }

    const activeId = active.id as string
    const overId = over.id as string

    if (activeId === overId) {
      setActiveId(null)
      return
    }

    // Find the lead and its current stage
    let activeLead: Lead | null = null
    let activeStageId: string | null = null
    
    for (const stage of stages) {
      const lead = stage.leads.find(l => l.id === activeId)
      if (lead) {
        activeLead = lead
        activeStageId = stage.id
        break
      }
    }

    if (!activeLead || !activeStageId) {
      setActiveId(null)
      return
    }

    // Find the target stage
    let targetStageId: string
    if (stages.some(stage => stage.id === overId)) {
      // Dropped on a stage column
      targetStageId = overId
    } else {
      // Dropped on another lead, find its stage
      for (const stage of stages) {
        if (stage.leads.some(l => l.id === overId)) {
          targetStageId = stage.id
          break
        }
      }
      if (!targetStageId!) {
        setActiveId(null)
        return
      }
    }

    // Update the stages
    const newStages = stages.map(stage => {
      if (stage.id === activeStageId) {
        // Remove lead from current stage
        return {
          ...stage,
          leads: stage.leads.filter(lead => lead.id !== activeId),
        }
      } else if (stage.id === targetStageId) {
        // Add lead to target stage
        const updatedLead = { ...activeLead, stageId: targetStageId }
        return {
          ...stage,
          leads: [...stage.leads, updatedLead],
        }
      }
      return stage
    })

    setStages(newStages)

    // In a real app, this would be an API call to update the lead's stage
    try {
      // await fetch(`/api/leads/${activeId}`, {
      //   method: 'PATCH',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ stageId: targetStageId }),
      // })
      console.log(`Lead ${activeId} moved to stage ${targetStageId}`)
    } catch (error) {
      console.error('Error updating lead stage:', error)
      // Revert the change on error
      // setStages(originalStages)
    }

    setActiveId(null)
  }

  if (status === 'loading' || isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Chargement...</div>
        </div>
      </DashboardLayout>
    )
  }

  if (!session) {
    return null
  }

  const activeLead = stages
    .flatMap(stage => stage.leads)
    .find(lead => lead.id === activeId)

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Pipeline des Ventes</h1>
            <p className="text-gray-600">
              Gérez vos leads avec le système de pipeline Kanban
            </p>
          </div>
          <Button onClick={() => router.push('/contacts')}>
            Nouveau Lead
          </Button>
        </div>

        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 h-[calc(100vh-200px)]">
            {stages.map((stage) => (
              <StageColumn key={stage.id} stage={stage} />
            ))}
          </div>
          
          <DragOverlay>
            {activeLead ? (
              <div className="opacity-90">
                <LeadCard lead={activeLead} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </DashboardLayout>
  )
}
