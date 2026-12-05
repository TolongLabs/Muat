import { cn } from 'cn'
import * as React from 'react'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground transition-colors duration-150 outline-none placeholder:text-muted-foreground hover:border-gray-800 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-gray-100 aria-invalid:border-danger-ink aria-invalid:ring-2 aria-invalid:ring-danger-ink md:text-sm',
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
