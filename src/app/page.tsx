import { PackageOpen } from 'lucide-react'
import { WorkspacePlaceholder } from '@/components/workspace-placeholder'

export default function PlanPage() {
  return (
    <WorkspacePlaceholder
      section="Dispatcher Workspace"
      title="Plan"
      description="Adapt the van load when a carton measures differently or the crew teaches you a new rule."
      icon={PackageOpen}
      detail={{
        title: 'Load Planner Coming Soon',
        description: 'The manifest, loader notes and revised load plan will appear here.'
      }}
      next={{ href: '/crew', label: 'Open crew view' }}
    />
  )
}
