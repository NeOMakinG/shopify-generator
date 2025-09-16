'use client'

import { Navigation } from '@/components/navigation'
import { ProperCaseConverter } from '@/components/proper-case-converter'

export default function ProperCasePage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Convert to Proper Case</h1>
          <p className="text-muted-foreground">
            Convert all product names to proper case (first word and first word after '-' uppercase, rest lowercase). 
            Ensures all names remain unique across your entire store.
          </p>
        </div>

        <ProperCaseConverter />
      </div>
    </div>
  )
}
