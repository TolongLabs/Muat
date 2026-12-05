import { cn } from 'cn'
import * as React from 'react'

/** Geist input: 40px tall with 16px text on mobile to avoid iOS zoom. */
function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base text-foreground transition-colors duration-150 outline-none placeholder:text-muted-foreground hover:border-gray-800 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-muted-foreground aria-invalid:border-danger-ink aria-invalid:ring-2 aria-invalid:ring-danger-ink md:text-sm',
        className
      )}
      {...props}
    />
  )
}

export { Input }
