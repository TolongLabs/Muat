import { Truck } from 'lucide-react'
import { WorkspacePlaceholder } from '@/components/workspace-placeholder'

export default function CrewPage() {
  return (
    <WorkspacePlaceholder
      section="Loading Dock"
      title="Crew View"
      description="See what goes aboard, which cartons stay strapped in, and what waits for the next trip."
      icon={Truck}
      detail={{
        title: 'No Approved Plan Yet',
        description:
          'The crew view will show the loading order once the dispatcher approves a checked plan.'
      }}
      next={{ href: '/', label: 'Back to plan' }}
    />
  )
}
