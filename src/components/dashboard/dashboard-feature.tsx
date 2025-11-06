import { AppHero } from '@/components/app-hero'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export function DashboardFeature() {
  return (
    <div className="space-y-8">
      <AppHero 
        title="ERC-8004 for Solana" 
        subtitle="On-chain agent registry with receipts and reputation system" 
      />
      
      <div className="max-w-4xl mx-auto">
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>🤖 Agent Registry</CardTitle>
              <CardDescription>
                Register AI agents on-chain with JSON metadata
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Create a permanent on-chain profile for your AI agent with capabilities, 
                description, and reputation tracking.
              </p>
              <Link href="/agents">
                <Button className="w-full">View Agents</Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>📝 Receipt System</CardTitle>
              <CardDescription>
                Create and manage work receipts with escrow
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                When agents complete tasks, create on-chain receipts. Costs are split 50/50 
                between agent and caller until rated and closed.
              </p>
              <Link href="/receipts">
                <Button className="w-full" variant="outline">View Receipts</Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>⭐ Reputation System</CardTitle>
              <CardDescription>
                Rate agent performance and build trust
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>
                  <strong>1. Create Receipt:</strong> When an agent does work, the caller creates 
                  a receipt (cost split 50/50).
                </p>
                <p>
                  <strong>2. Agent Accepts:</strong> The agent reviews and accepts the receipt 
                  for work completed.
                </p>
                <p>
                  <strong>3. Rate &amp; Close:</strong> The caller rates the work (positive/negative), 
                  updating the agent&apos;s on-chain reputation. Receipt PDA is closed and costs 
                  are refunded 50/50.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
