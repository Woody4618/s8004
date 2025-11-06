'use client'

import { getCounterProgram, getCounterProgramId } from '@project/anchor'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { Cluster, PublicKey } from '@solana/web3.js'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useCluster } from '../cluster/cluster-data-access'
import { useAnchorProvider } from '../solana/solana-provider'
import { useTransactionToast } from '../use-transaction-toast'
import { toast } from 'sonner'
import BN from 'bn.js'

export function useAgentProgram() {
  const { connection } = useConnection()
  const { cluster } = useCluster()
  const transactionToast = useTransactionToast()
  const provider = useAnchorProvider()
  const wallet = useWallet()
  const programId = useMemo(() => getCounterProgramId(cluster.network as Cluster), [cluster])
  const program = useMemo(() => getCounterProgram(provider, programId), [provider, programId])

  const agents = useQuery({
    queryKey: ['agent', 'all', { cluster }],
    queryFn: () => program.account.agent.all(),
  })

  const getProgramAccount = useQuery({
    queryKey: ['get-program-account', { cluster }],
    queryFn: () => connection.getParsedAccountInfo(programId),
  })

  const registerAgent = useMutation({
    mutationKey: ['agent', 'register', { cluster }],
    mutationFn: async ({ agentData }: { agentData: string }) => {
      if (!wallet.publicKey) throw new Error('Wallet not connected')

      const [agentPda] = PublicKey.findProgramAddressSync(
        [Buffer.from('agent'), wallet.publicKey.toBuffer()],
        programId
      )

      return program.methods
        .registerAgent(agentData)
        .accountsPartial({
          owner: wallet.publicKey,
          agent: agentPda,
        })
        .rpc()
    },
    onSuccess: async (signature) => {
      transactionToast(signature)
      await agents.refetch()
    },
    onError: (error: Error) => {
      toast.error(`Failed to register agent: ${error.message}`)
    },
  })

  return {
    program,
    programId,
    agents,
    getProgramAccount,
    registerAgent,
  }
}

export function useAgentAccount({ owner }: { owner: PublicKey }) {
  const { cluster } = useCluster()
  const transactionToast = useTransactionToast()
  const { program, agents, programId } = useAgentProgram()

  const agentPda = useMemo(() => {
    const [pda] = PublicKey.findProgramAddressSync(
      [Buffer.from('agent'), owner.toBuffer()],
      programId
    )
    return pda
  }, [owner, programId])

  const accountQuery = useQuery({
    queryKey: ['agent', 'fetch', { cluster, owner: owner.toString() }],
    queryFn: () => program.account.agent.fetch(agentPda),
  })

  const updateAgentData = useMutation({
    mutationKey: ['agent', 'update', { cluster, owner: owner.toString() }],
    mutationFn: (newAgentData: string) =>
      program.methods
        .updateAgentData(newAgentData)
        .accountsPartial({
          owner,
          agent: agentPda,
        })
        .rpc(),
    onSuccess: async (tx) => {
      transactionToast(tx)
      await accountQuery.refetch()
      await agents.refetch()
    },
    onError: (error: Error) => {
      toast.error(`Failed to update agent: ${error.message}`)
    },
  })

  const closeAgent = useMutation({
    mutationKey: ['agent', 'close', { cluster, owner: owner.toString() }],
    mutationFn: () =>
      program.methods
        .closeAgent()
        .accountsPartial({
          owner,
          agent: agentPda,
        })
        .rpc(),
    onSuccess: async (tx) => {
      transactionToast(tx)
      await agents.refetch()
    },
    onError: (error: Error) => {
      toast.error(`Failed to close agent: ${error.message}`)
    },
  })

  return {
    agentPda,
    accountQuery,
    updateAgentData,
    closeAgent,
  }
}

export function useReceiptOperations() {
  const { cluster } = useCluster()
  const transactionToast = useTransactionToast()
  const { program, programId } = useAgentProgram()
  const wallet = useWallet()

  const createReceipt = useMutation({
    mutationKey: ['receipt', 'create', { cluster }],
    mutationFn: async ({
      agentOwner,
      taskDescription,
    }: {
      agentOwner: PublicKey
      taskDescription: string
    }) => {
      if (!wallet.publicKey) throw new Error('Wallet not connected')

      const receiptId = new BN(Date.now())
      
      const [agentPda] = PublicKey.findProgramAddressSync(
        [Buffer.from('agent'), agentOwner.toBuffer()],
        programId
      )
      
      const [receiptPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from('receipt'),
          agentPda.toBuffer(),
          wallet.publicKey.toBuffer(),
          receiptId.toArrayLike(Buffer, 'le', 8),
        ],
        programId
      )

      return program.methods
        .createReceipt(receiptId, taskDescription)
        .accountsPartial({
          caller: wallet.publicKey,
          agent: agentPda,
          agentOwner,
          receipt: receiptPda,
        })
        .rpc()
    },
    onSuccess: (signature) => {
      transactionToast(signature)
      toast.success('Receipt created successfully')
    },
    onError: (error: Error) => {
      toast.error(`Failed to create receipt: ${error.message}`)
    },
  })

  const acceptReceipt = useMutation({
    mutationKey: ['receipt', 'accept', { cluster }],
    mutationFn: async ({ receiptPda }: { receiptPda: PublicKey }) => {
      if (!wallet.publicKey) throw new Error('Wallet not connected')

      const [agentPda] = PublicKey.findProgramAddressSync(
        [Buffer.from('agent'), wallet.publicKey.toBuffer()],
        programId
      )

      return program.methods
        .acceptReceipt()
        .accountsPartial({
          agentOwner: wallet.publicKey,
          agent: agentPda,
          receipt: receiptPda,
        })
        .rpc()
    },
    onSuccess: (signature) => {
      transactionToast(signature)
      toast.success('Receipt accepted successfully')
    },
    onError: (error: Error) => {
      toast.error(`Failed to accept receipt: ${error.message}`)
    },
  })

  const rateAndCloseReceipt = useMutation({
    mutationKey: ['receipt', 'rate', { cluster }],
    mutationFn: async ({
      receiptPda,
      isPositive,
    }: {
      receiptPda: PublicKey
      isPositive: boolean
    }) => {
      if (!wallet.publicKey) throw new Error('Wallet not connected')

      const receipt = await program.account.receipt.fetch(receiptPda)
      const agent = await program.account.agent.fetch(receipt.agent)

      return program.methods
        .rateAndCloseReceipt(isPositive)
        .accountsPartial({
          caller: wallet.publicKey,
          agent: receipt.agent,
          agentOwner: agent.owner,
          receipt: receiptPda,
        })
        .rpc()
    },
    onSuccess: (signature) => {
      transactionToast(signature)
      toast.success('Receipt rated and closed successfully')
    },
    onError: (error: Error) => {
      toast.error(`Failed to rate receipt: ${error.message}`)
    },
  })

  const getReceiptsForAgent = useQuery({
    queryKey: ['receipts', 'agent', { cluster, wallet: wallet.publicKey?.toString() }],
    queryFn: async () => {
      if (!wallet.publicKey) return []
      
      const [agentPda] = PublicKey.findProgramAddressSync(
        [Buffer.from('agent'), wallet.publicKey.toBuffer()],
        programId
      )

      return program.account.receipt.all([
        {
          memcmp: {
            offset: 8,
            bytes: agentPda.toBase58(),
          },
        },
      ])
    },
    enabled: !!wallet.publicKey,
  })

  const getReceiptsCreatedByUser = useQuery({
    queryKey: ['receipts', 'caller', { cluster, wallet: wallet.publicKey?.toString() }],
    queryFn: async () => {
      if (!wallet.publicKey) return []

      return program.account.receipt.all([
        {
          memcmp: {
            offset: 8 + 32,
            bytes: wallet.publicKey.toBase58(),
          },
        },
      ])
    },
    enabled: !!wallet.publicKey,
  })

  return {
    createReceipt,
    acceptReceipt,
    rateAndCloseReceipt,
    getReceiptsForAgent,
    getReceiptsCreatedByUser,
  }
}

