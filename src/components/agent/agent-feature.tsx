'use client'

import { useWallet } from '@solana/wallet-adapter-react'
import { WalletButton } from '../solana/solana-provider'
import { AgentCard, ReceiptCard } from './agent-ui'
import { useAgentProgram, useReceiptOperations, useAgentAccount } from './agent-data-access'
import { useState, useMemo } from 'react'
import { Button } from '../ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { PublicKey } from '@solana/web3.js'

export function AgentRegistryFeature() {
  const [activeTab, setActiveTab] = useState<'browse' | 'register'>('browse')

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-2">Agent Registry</h2>
        <p className="text-muted-foreground">
          Register AI agents, create receipts for work, and manage ratings on-chain
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b">
        <Button
          variant={activeTab === 'browse' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('browse')}
          className="rounded-b-none"
        >
          🔍 Browse Agents
        </Button>
        <Button
          variant={activeTab === 'register' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('register')}
          className="rounded-b-none"
        >
          ➕ Register New Agent
        </Button>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'browse' && <AgentList />}
        {activeTab === 'register' && <AgentCreate />}
      </div>
    </div>
  )
}

function AgentCreate() {
  const { registerAgent } = useAgentProgram()
  const wallet = useWallet()
  const [agentJson, setAgentJson] = useState('')
  const [isEditingJson, setIsEditingJson] = useState(false)

  const { accountQuery } = useAgentAccount({
    owner: wallet.publicKey || PublicKey.default,
  })

  const hasAgent = accountQuery.data !== null && accountQuery.data !== undefined

  const defaultAgentData = {
    type: 'https://eips.ethereum.org/EIPS/eip-8004#registration-v1',
    name: 'MyAgent',
    description: 'A helpful AI agent that performs automated tasks',
    image: 'https://example.com/agent-image.png',
    endpoints: [
      {
        name: 'A2A',
        endpoint: 'https://agent.example/.well-known/agent-card.json',
        version: '0.3.0',
      },
      {
        name: 'MCP',
        endpoint: 'https://mcp.agent.example/',
        version: '2025-06-18',
      },
    ],
    registrations: [
      {
        agentId: 1,
        agentRegistry: 'solana:devnet:H3HS3NsQe2fgWqSnyF1NcFmB6yaBu7ZVZ2YYN5QdNpHn',
      },
    ],
    supportedTrust: ['reputation', 'crypto-economic'],
  }

  const loadPreset = () => {
    setAgentJson(JSON.stringify(defaultAgentData, null, 2))
    setIsEditingJson(true)
  }

  if (!wallet.publicKey) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Register Your Agent</CardTitle>
          <CardDescription>Connect your wallet to register an agent</CardDescription>
        </CardHeader>
        <CardContent>
          <WalletButton />
        </CardContent>
      </Card>
    )
  }

  if (hasAgent) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your Agent</CardTitle>
          <CardDescription>You have already registered an agent</CardDescription>
        </CardHeader>
        <CardContent>
          <AgentCard owner={wallet.publicKey} />
        </CardContent>
      </Card>
    )
  }

  const handleRegister = () => {
    try {
      // Validate JSON
      JSON.parse(agentJson)
      registerAgent.mutate({ agentData: agentJson })
      setAgentJson('')
      setIsEditingJson(false)
    } catch (error) {
      alert('Invalid JSON format. Please check your agent data.')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Register Your Agent</CardTitle>
        <CardDescription>Create an on-chain agent profile following ERC-8004 format</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isEditingJson ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Register your agent with ERC-8004 compatible JSON metadata including endpoints,
              registrations, and trust mechanisms.
            </p>
            <div className="flex gap-2">
              <Button onClick={loadPreset} variant="outline">
                📋 Load Preset Template
              </Button>
              <Button onClick={() => setIsEditingJson(true)} variant="outline">
                ✏️ Create Custom JSON
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="agent-json">Agent Registration Data (ERC-8004 Format)</Label>
                <Button onClick={loadPreset} variant="ghost" size="sm">
                  Reset to Preset
                </Button>
              </div>
              <textarea
                id="agent-json"
                className="w-full min-h-[400px] p-3 border rounded font-mono text-xs"
                value={agentJson}
                onChange={(e) => setAgentJson(e.target.value)}
                placeholder={JSON.stringify(defaultAgentData, null, 2)}
              />
              <p className="text-xs text-muted-foreground mt-2">
                Required fields: type, name, description, image, endpoints, registrations
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleRegister}
                disabled={!agentJson || registerAgent.isPending}
              >
                {registerAgent.isPending ? 'Registering...' : 'Register Agent'}
              </Button>
              <Button
                onClick={() => {
                  setIsEditingJson(false)
                  setAgentJson('')
                }}
                variant="outline"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function AgentList() {
  const { agents } = useAgentProgram()

  if (agents.isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">Loading agents...</div>
        </CardContent>
      </Card>
    )
  }

  if (!agents.data || agents.data.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-muted-foreground">No agents registered yet</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div>
      <h3 className="text-2xl font-bold mb-4">All Registered Agents</h3>
      <div className="grid gap-4 md:grid-cols-2">
        {agents.data.map((agent) => (
          <AgentCard key={agent.publicKey.toString()} owner={agent.account.owner} />
        ))}
      </div>
    </div>
  )
}

export function ReceiptsFeature() {
  const wallet = useWallet()
  const { getReceiptsForAgent, getReceiptsCreatedByUser } = useReceiptOperations()
  const { programId } = useAgentProgram()
  const [view, setView] = useState<'agent' | 'caller'>('agent')

  const receipts = view === 'agent' ? getReceiptsForAgent : getReceiptsCreatedByUser

  const agentPda = useMemo(() => {
    if (!wallet.publicKey) return null
    const [pda] = PublicKey.findProgramAddressSync(
      [Buffer.from('agent'), wallet.publicKey.toBuffer()],
      programId
    )
    return pda
  }, [wallet.publicKey, programId])

  if (!wallet.publicKey) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your Receipts</CardTitle>
          <CardDescription>Connect your wallet to view your receipts</CardDescription>
        </CardHeader>
        <CardContent>
          <WalletButton />
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-2">Receipts</h2>
        <p className="text-muted-foreground">
          View and manage receipts for work done by agents
        </p>
      </div>

      <div className="flex gap-2">
        <Button
          onClick={() => setView('agent')}
          variant={view === 'agent' ? 'default' : 'outline'}
        >
          As Agent
        </Button>
        <Button
          onClick={() => setView('caller')}
          variant={view === 'caller' ? 'default' : 'outline'}
        >
          As Caller
        </Button>
      </div>

      {receipts.isLoading && (
        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse">Loading receipts...</div>
          </CardContent>
        </Card>
      )}

      {!receipts.isLoading && (!receipts.data || receipts.data.length === 0) && (
        <Card>
          <CardContent className="p-6">
            <div className="text-muted-foreground">
              No receipts found for this view
            </div>
          </CardContent>
        </Card>
      )}

      {receipts.data && receipts.data.length > 0 && wallet.publicKey && (
        <div className="grid gap-4 md:grid-cols-2">
          {receipts.data.map((receipt) => (
            <ReceiptCard
              key={receipt.publicKey.toString()}
              receipt={receipt}
              publicKey={agentPda || wallet.publicKey!}
              onAction={() => {
                receipts.refetch()
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

