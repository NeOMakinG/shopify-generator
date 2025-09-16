'use client'

import { useState } from 'react'
import { DuplicateDetector } from '@/components/duplicate-detector'
import { Navigation } from '@/components/navigation'

export default function DuplicatesPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Product Name Duplicates</h1>
          <p className="text-muted-foreground">
            Detect and fix duplicate product names using AI
          </p>
        </div>

        <div className="h-[calc(100vh-200px)]">
          <DuplicateDetector />
        </div>
      </div>
    </div>
  )
}
