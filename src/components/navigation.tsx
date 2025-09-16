'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const Navigation = () => {
  const pathname = usePathname()

        const navItems = [
          {
            href: '/',
            label: 'Generate Products',
            description: 'Generate new products from images'
          },
          {
            href: '/products',
            label: 'Manage Products',
            description: 'Manage existing Shopify products'
          },
          {
            href: '/duplicates',
            label: 'Fix Duplicates',
            description: 'Detect and fix duplicate product names'
          },
          {
            href: '/proper-case',
            label: 'Proper Case',
            description: 'Convert product names to proper case'
          }
        ]

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link href="/" className="text-xl font-bold">
              Shopify Generator
            </Link>
            <div className="flex items-center space-x-4">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  <Button
                    variant={pathname === item.href ? 'default' : 'ghost'}
                    className="h-auto p-2"
                  >
                    <div className="text-left">
                      <div className="font-medium">{item.label}</div>
                      <div className="text-xs text-muted-foreground">
                        {item.description}
                      </div>
                    </div>
                  </Button>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
