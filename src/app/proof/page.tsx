import { ClipboardCheck } from 'lucide-react'
import { WorkspacePlaceholder } from '@/components/workspace-placeholder'

export default function ProofPage() {
  return (
    <WorkspacePlaceholder
      section="Build Evidence"
      title="Proof"
      description="See how Muat checks a plan before it reaches the loading crew."
      icon={ClipboardCheck}
      detail={{
        title: 'Check Results Coming Soon',
        description:
          'This view will show the independent checks, seeded tests and a rejected example.'
      }}
      next={{ href: '/', label: 'Back to plan' }}
    />
  )
}
