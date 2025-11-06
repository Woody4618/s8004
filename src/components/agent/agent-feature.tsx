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
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold mb-2">Agent Registry</h2>
        <p className="text-muted-foreground">
          Register AI agents, create receipts for work, and manage ratings on-chain
        </p>
      </div>
      <AgentCreate />
      <AgentList />
    </div>
  )
}

function AgentCreate() {
  const { registerAgent } = useAgentProgram()
  const wallet = useWallet()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [capabilities, setCapabilities] = useState('')

  const { accountQuery } = useAgentAccount({
    owner: wallet.publicKey || PublicKey.default,
  })

  const hasAgent = accountQuery.data !== null && accountQuery.data !== undefined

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
    const agentData = JSON.stringify({
      name,
      description,
      capabilities: capabilities.split(',').map((c) => c.trim()).filter(Boolean),
    })
    registerAgent.mutate({ agentData })
    setName('')
    setDescription('')
    setCapabilities('')
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Register Your Agent</CardTitle>
        <CardDescription>Create an on-chain agent profile</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="name">Agent Name</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My AI Agent"
          />
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <Input
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your agent's purpose"
          />
        </div>
        <div>
          <Label htmlFor="capabilities">Capabilities (comma-separated)</Label>
          <Input
            id="capabilities"
            value={capabilities}
            onChange={(e) => setCapabilities(e.target.value)}
            placeholder="data-processing, api-calls, ml-inference"
          />
        </div>
        <Button
          onClick={handleRegister}
          disabled={!name || !description || registerAgent.isPending}
        >
          {registerAgent.isPending ? 'Registering...' : 'Register Agent'}
        </Button>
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

