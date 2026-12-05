import { ArrowRight, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

type WorkspacePlaceholderProps = {
  section: string
  title: string
  description: string
  icon: LucideIcon
  detail: { title: string; description: string }
  next: { href: string; label: string }
}

export function WorkspacePlaceholder({
  section,
  title,
  description,
  icon: Icon,
  detail,
  next
}: WorkspacePlaceholderProps) {
  return (
    <section className="grid gap-3" aria-labelledby="workspace-title">
      <div className="workspace-stipple rounded-[18px] bg-soft-tint p-6 shadow-material-base sm:p-10">
        <p className="font-mono text-sm font-medium text-soft-tint-foreground">{section}</p>
        <h1
          id="workspace-title"
          className="mt-3 text-[39px] leading-[1.04] font-bold tracking-[-0.035em] sm:text-5xl"
        >
          {title}
        </h1>
        <p className="mt-3 max-w-xl font-editorial text-lg text-muted-foreground sm:text-xl">
          {description}
        </p>
      </div>
      <Card className="rounded-[18px]">
        <CardHeader>
          <Icon aria-hidden="true" className="mb-1 size-6 text-primary-ink" />
          <CardTitle>{detail.title}</CardTitle>
          <CardDescription className="type-copy-16 max-w-xl">{detail.description}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild size="lg" className="rounded-[9px]">
            <Link href={next.href}>
              {next.label}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </section>
  )
}
