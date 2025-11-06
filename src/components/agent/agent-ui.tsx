'use client'

import { useWallet } from '@solana/wallet-adapter-react'
import { PublicKey } from '@solana/web3.js'
import { useState } from 'react'
import { useAgentAccount, useReceiptOperations } from './agent-data-access'
import { Button } from '../ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'
import { Input } from '../ui/input'
import { Label } from '../ui/label'

export function AgentCard({ owner }: { owner: PublicKey }) {
  const { accountQuery, updateAgentData, closeAgent } = useAgentAccount({ owner })
  const [isEditing, setIsEditing] = useState(false)
  const [newData, setNewData] = useState('')
  const wallet = useWallet()

  const agent = accountQuery.data
  const isOwner = wallet.publicKey?.toString() === owner.toString()

  if (accountQuery.isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">Loading agent data...</div>
        </CardContent>
      </Card>
    )
  }

  if (!agent) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-red-500">Agent not found</div>
        </CardContent>
      </Card>
    )
  }

  let parsedData: Record<string, unknown>
  try {
    parsedData = JSON.parse(agent.agentData) as Record<string, unknown>
  } catch {
    parsedData = { raw: agent.agentData }
  }

  const endpoints = parsedData.endpoints as Array<{ name: string; endpoint: string; version?: string }> | undefined
  const registrations = parsedData.registrations as Array<{ agentId: number; agentRegistry: string }> | undefined
  const supportedTrust = parsedData.supportedTrust as string[] | undefined

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{(parsedData.name as string) || 'Agent'}</span>
          <div className="flex items-center gap-2">
            <span className="text-sm font-normal text-muted-foreground">
              ⭐ {agent.rating.toString()}/{agent.totalReceipts.toString()}
            </span>
          </div>
        </CardTitle>
        <CardDescription className="text-xs break-all">
          Owner: {owner.toString()}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground">{(parsedData.description as string) || 'No description'}</p>
        </div>

        {endpoints && endpoints.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold mb-2">Endpoints</h4>
            <div className="space-y-2">
              {endpoints.map((ep, idx) => (
                <div key={idx} className="bg-muted p-2 rounded text-xs">
                  <div className="font-semibold">{ep.name} {ep.version && `(v${ep.version})`}</div>
                  <div className="text-muted-foreground break-all">{ep.endpoint}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {registrations && registrations.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold mb-2">Registrations</h4>
            <div className="space-y-1 text-xs">
              {registrations.map((reg, idx) => (
                <div key={idx} className="bg-muted p-2 rounded">
                  <div>Agent ID: {reg.agentId}</div>
                  <div className="text-muted-foreground break-all">{reg.agentRegistry}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {supportedTrust && supportedTrust.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold mb-2">Supported Trust Mechanisms</h4>
            <div className="flex flex-wrap gap-2">
              {supportedTrust.map((trust, idx) => (
                <span key={idx} className="bg-muted px-2 py-1 rounded text-xs">
                  {trust}
                </span>
              ))}
            </div>
          </div>
        )}

        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
            View Raw JSON
          </summary>
          <pre className="bg-muted p-3 rounded mt-2 overflow-auto max-h-48">
            {JSON.stringify(parsedData, null, 2)}
          </pre>
        </details>

        {isOwner && !isEditing && (
          <div className="flex gap-2">
            <Button
              onClick={() => {
                setNewData(agent.agentData)
                setIsEditing(true)
              }}
              variant="outline"
              size="sm"
            >
              Edit Data
            </Button>
            <Button
              onClick={() => closeAgent.mutate()}
              variant="destructive"
              size="sm"
              disabled={closeAgent.isPending}
            >
              {closeAgent.isPending ? 'Closing...' : 'Close Agent'}
            </Button>
          </div>
        )}

        {isOwner && isEditing && (
          <div className="space-y-3">
            <div>
              <Label htmlFor="agent-data">Agent Data (JSON)</Label>
              <textarea
                id="agent-data"
                className="w-full min-h-[120px] p-2 border rounded font-mono text-sm"
                value={newData}
                onChange={(e) => setNewData(e.target.value)}
                placeholder='{"name": "My Agent", "description": "..."}'
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  updateAgentData.mutate(newData)
                  setIsEditing(false)
                }}
                disabled={updateAgentData.isPending}
                size="sm"
              >
                {updateAgentData.isPending ? 'Updating...' : 'Save'}
              </Button>
              <Button
                onClick={() => setIsEditing(false)}
                variant="outline"
                size="sm"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {!isOwner && (
          <CreateReceiptForm agentOwner={owner} />
        )}
      </CardContent>
    </Card>
  )
}

function CreateReceiptForm({ agentOwner }: { agentOwner: PublicKey }) {
  const [taskDescription, setTaskDescription] = useState('')
  const { createReceipt } = useReceiptOperations()

  return (
    <div className="border-t pt-4 space-y-3">
      <h4 className="text-sm font-semibold">Create Receipt for This Agent</h4>
      <div>
        <Label htmlFor="task-description">Task Description</Label>
        <Input
          id="task-description"
          value={taskDescription}
          onChange={(e) => setTaskDescription(e.target.value)}
          placeholder="Describe the task..."
        />
      </div>
      <Button
        onClick={() => {
          createReceipt.mutate({ agentOwner, taskDescription })
          setTaskDescription('')
        }}
        disabled={!taskDescription || createReceipt.isPending}
        size="sm"
      >
        {createReceipt.isPending ? 'Creating...' : 'Create Receipt'}
      </Button>
    </div>
  )
}

export function ReceiptCard({
  receipt,
  publicKey,
  onAction,
}: {
  receipt: {
    publicKey: PublicKey
    account: {
      agent: PublicKey
      caller: PublicKey
      taskDescription: string
      status: Record<string, unknown>
      receiptId: { toString: () => string }
      createdAt: { toNumber: () => number }
      acceptedAt: { toNumber: () => number } | null
    }
  }
  publicKey: PublicKey
  onAction?: () => void
}) {
  const { acceptReceipt, rateAndCloseReceipt } = useReceiptOperations()
  const wallet = useWallet()

  const isAgent = receipt.account.agent.toString() === publicKey.toString()
  const isCaller = receipt.account.caller.toString() === wallet.publicKey?.toString()
  const status = receipt.account.status
  const isPending = 'pending' in status
  const isAccepted = 'accepted' in status

  const handleAccept = async () => {
    await acceptReceipt.mutateAsync({ receiptPda: receipt.publicKey })
    onAction?.()
  }

  const handleRate = async (isPositive: boolean) => {
    await rateAndCloseReceipt.mutateAsync({
      receiptPda: receipt.publicKey,
      isPositive,
    })
    onAction?.()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Receipt</CardTitle>
        <CardDescription className="text-xs break-all space-y-1">
          <div>ID: {receipt.account.receiptId.toString()}</div>
          <div>Status: {Object.keys(status)[0]}</div>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <div className="text-sm font-semibold">Task Description</div>
          <div className="text-sm text-muted-foreground">{receipt.account.taskDescription}</div>
        </div>

        <div className="text-xs space-y-1">
          <div className="break-all">Agent: {receipt.account.agent.toString()}</div>
          <div className="break-all">Caller: {receipt.account.caller.toString()}</div>
          <div>
            Created: {new Date(receipt.account.createdAt.toNumber() * 1000).toLocaleString()}
          </div>
          {receipt.account.acceptedAt && (
            <div>
              Accepted: {new Date(receipt.account.acceptedAt.toNumber() * 1000).toLocaleString()}
            </div>
          )}
        </div>

        {isAgent && isPending && (
          <Button onClick={handleAccept} disabled={acceptReceipt.isPending} size="sm">
            {acceptReceipt.isPending ? 'Accepting...' : 'Accept Receipt'}
          </Button>
        )}

        {isCaller && isAccepted && (
          <div className="flex gap-2">
            <Button
              onClick={() => handleRate(true)}
              disabled={rateAndCloseReceipt.isPending}
              size="sm"
            >
              👍 Rate Positive
            </Button>
            <Button
              onClick={() => handleRate(false)}
              disabled={rateAndCloseReceipt.isPending}
              variant="outline"
              size="sm"
            >
              👎 Rate Negative
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

