import * as anchor from '@coral-xyz/anchor'
import { Program } from '@coral-xyz/anchor'
import { PublicKey } from '@solana/web3.js'
import { Counter } from '../target/types/counter'

describe('Agent Registry & Receipt System', () => {
  // Configure the client to use the local cluster.
  const provider = anchor.AnchorProvider.env()
  anchor.setProvider(provider)
  const payer = provider.wallet as anchor.Wallet

  const program = anchor.workspace.Counter as Program<Counter>

  // Test accounts
  let agentOwner: anchor.web3.Keypair
  let caller: anchor.web3.Keypair
  let agentPda: PublicKey
  let agentBump: number

  beforeAll(() => {
    agentOwner = anchor.web3.Keypair.generate()
    caller = anchor.web3.Keypair.generate()
  })

  // Helper function to airdrop SOL
  async function airdrop(publicKey: PublicKey, amount: number) {
    const signature = await provider.connection.requestAirdrop(
      publicKey,
      amount * anchor.web3.LAMPORTS_PER_SOL
    )
    const latestBlockhash = await provider.connection.getLatestBlockhash()
    await provider.connection.confirmTransaction({
      signature,
      ...latestBlockhash,
    })
  }

  it('Setup: Airdrop SOL to test accounts', async () => {
    await airdrop(agentOwner.publicKey, 5)
    await airdrop(caller.publicKey, 5)

    // Verify balances
    const agentBalance = await provider.connection.getBalance(agentOwner.publicKey)
    const callerBalance = await provider.connection.getBalance(caller.publicKey)

    expect(agentBalance).toBeGreaterThan(0)
    expect(callerBalance).toBeGreaterThan(0)
  })

  describe('Agent Registration', () => {
    it('Register a new agent with JSON data', async () => {
      const agentData = JSON.stringify({
        name: 'Test Agent',
        description: 'A test agent for automated tasks',
        capabilities: ['data-processing', 'api-calls'],
      })

      ;[agentPda, agentBump] = PublicKey.findProgramAddressSync(
        [Buffer.from('agent'), agentOwner.publicKey.toBuffer()],
        program.programId
      )

      await program.methods
        .registerAgent(agentData)
        .accounts({
          owner: agentOwner.publicKey,
          agent: agentPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([agentOwner])
        .rpc()

      const agent = await program.account.agent.fetch(agentPda)

      expect(agent.owner.toString()).toEqual(agentOwner.publicKey.toString())
      expect(agent.agentData).toEqual(agentData)
      expect(agent.rating.toString()).toEqual('0')
      expect(agent.totalReceipts.toString()).toEqual('0')
      expect(agent.bump).toEqual(agentBump)
    })

    it('Update agent data', async () => {
      const newAgentData = JSON.stringify({
        name: 'Updated Test Agent',
        description: 'An updated test agent',
        capabilities: ['data-processing', 'api-calls', 'ml-inference'],
      })

      await program.methods
        .updateAgentData(newAgentData)
        .accounts({
          owner: agentOwner.publicKey,
          agent: agentPda,
        })
        .signers([agentOwner])
        .rpc()

      const agent = await program.account.agent.fetch(agentPda)
      expect(agent.agentData).toEqual(newAgentData)
    })

    it('Fail to update agent data with wrong owner', async () => {
      const wrongOwner = anchor.web3.Keypair.generate()
      await airdrop(wrongOwner.publicKey, 1)

      const newAgentData = JSON.stringify({ name: 'Hacked Agent' })

      try {
        await program.methods
          .updateAgentData(newAgentData)
          .accounts({
            owner: wrongOwner.publicKey,
            agent: agentPda,
          })
          .signers([wrongOwner])
          .rpc()
        
        fail('Should have thrown an error')
      } catch (error) {
        expect(error).toBeDefined()
      }
    })
  })

  describe('Receipt System', () => {
    let receiptPda: PublicKey
    let receiptBump: number
    let receiptId: anchor.BN

    it('Create a receipt for agent work', async () => {
      const taskDescription = 'Process customer data and generate report'
      receiptId = new anchor.BN(Date.now())

      const [receiptPdaCalc] = PublicKey.findProgramAddressSync(
        [
          Buffer.from('receipt'),
          agentPda.toBuffer(),
          caller.publicKey.toBuffer(),
          receiptId.toArrayLike(Buffer, 'le', 8),
        ],
        program.programId
      )

      receiptPda = receiptPdaCalc

      await program.methods
        .createReceipt(receiptId, taskDescription)
        .accounts({
          caller: caller.publicKey,
          agent: agentPda,
          agentOwner: agentOwner.publicKey,
          receipt: receiptPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([caller])
        .rpc()

      const receipt = await program.account.receipt.fetch(receiptPda)

      expect(receipt.agent.toString()).toEqual(agentPda.toString())
      expect(receipt.caller.toString()).toEqual(caller.publicKey.toString())
      expect(receipt.taskDescription).toEqual(taskDescription)
      expect(receipt.receiptId.toString()).toEqual(receiptId.toString())
      expect(receipt.status).toEqual({ pending: {} })
      expect(receipt.rating).toBeNull()
      expect(receipt.acceptedAt).toBeNull()
    })

    it('Agent accepts the receipt', async () => {
      await program.methods
        .acceptReceipt()
        .accounts({
          agentOwner: agentOwner.publicKey,
          agent: agentPda,
          receipt: receiptPda,
        })
        .signers([agentOwner])
        .rpc()

      const receipt = await program.account.receipt.fetch(receiptPda)

      expect(receipt.status).toEqual({ accepted: {} })
      expect(receipt.acceptedAt).not.toBeNull()
    })

    it('Fail to accept receipt with wrong agent owner', async () => {
      // Create another receipt first
      const taskDescription = 'Another task'
      const newReceiptId = new anchor.BN(Date.now() + 1000)

      const [newReceiptPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from('receipt'),
          agentPda.toBuffer(),
          caller.publicKey.toBuffer(),
          newReceiptId.toArrayLike(Buffer, 'le', 8),
        ],
        program.programId
      )

      await program.methods
        .createReceipt(newReceiptId, taskDescription)
        .accounts({
          caller: caller.publicKey,
          agent: agentPda,
          agentOwner: agentOwner.publicKey,
          receipt: newReceiptPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([caller])
        .rpc()

      const wrongAgent = anchor.web3.Keypair.generate()
      await airdrop(wrongAgent.publicKey, 1)

      try {
        await program.methods
          .acceptReceipt()
          .accounts({
            agentOwner: wrongAgent.publicKey,
            agent: agentPda,
            receipt: newReceiptPda,
          })
          .signers([wrongAgent])
          .rpc()
        
        fail('Should have thrown an error')
      } catch (error) {
        expect(error).toBeDefined()
      }
    })

    it('Rate receipt positive and close it', async () => {
      const agentBefore = await program.account.agent.fetch(agentPda)
      const ratingBefore = agentBefore.rating.toNumber()
      const totalReceiptsBefore = agentBefore.totalReceipts.toNumber()

      await program.methods
        .rateAndCloseReceipt(true)
        .accounts({
          caller: caller.publicKey,
          agent: agentPda,
          agentOwner: agentOwner.publicKey,
          receipt: receiptPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([caller])
        .rpc()

      // Verify agent rating updated
      const agentAfter = await program.account.agent.fetch(agentPda)
      expect(agentAfter.rating.toNumber()).toEqual(ratingBefore + 1)
      expect(agentAfter.totalReceipts.toNumber()).toEqual(totalReceiptsBefore + 1)

      // Verify receipt is closed
      const receiptAccount = await program.account.receipt.fetchNullable(receiptPda)
      expect(receiptAccount).toBeNull()
    })

    it('Full workflow: Create, accept, and rate negative', async () => {
      const taskDescription = 'Generate monthly analytics report'
      const newReceiptId = new anchor.BN(Date.now() + 2000)

      const [newReceiptPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from('receipt'),
          agentPda.toBuffer(),
          caller.publicKey.toBuffer(),
          newReceiptId.toArrayLike(Buffer, 'le', 8),
        ],
        program.programId
      )

      // Create receipt
      await program.methods
        .createReceipt(newReceiptId, taskDescription)
        .accounts({
          caller: caller.publicKey,
          agent: agentPda,
          agentOwner: agentOwner.publicKey,
          receipt: newReceiptPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([caller])
        .rpc()

      // Accept receipt
      await program.methods
        .acceptReceipt()
        .accounts({
          agentOwner: agentOwner.publicKey,
          agent: agentPda,
          receipt: newReceiptPda,
        })
        .signers([agentOwner])
        .rpc()

      const agentBefore = await program.account.agent.fetch(agentPda)
      const ratingBefore = agentBefore.rating.toNumber()

      // Rate negative
      await program.methods
        .rateAndCloseReceipt(false)
        .accounts({
          caller: caller.publicKey,
          agent: agentPda,
          agentOwner: agentOwner.publicKey,
          receipt: newReceiptPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([caller])
        .rpc()

      const agentAfter = await program.account.agent.fetch(agentPda)
      expect(agentAfter.rating.toNumber()).toEqual(ratingBefore - 1)
    })

    it('Fail to rate receipt that is not accepted', async () => {
      const taskDescription = 'Task that wont be accepted'
      const newReceiptId = new anchor.BN(Date.now() + 3000)

      const [newReceiptPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from('receipt'),
          agentPda.toBuffer(),
          caller.publicKey.toBuffer(),
          newReceiptId.toArrayLike(Buffer, 'le', 8),
        ],
        program.programId
      )

      await program.methods
        .createReceipt(newReceiptId, taskDescription)
        .accounts({
          caller: caller.publicKey,
          agent: agentPda,
          agentOwner: agentOwner.publicKey,
          receipt: newReceiptPda,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([caller])
        .rpc()

      try {
        await program.methods
          .rateAndCloseReceipt(true)
          .accounts({
            caller: caller.publicKey,
            agent: agentPda,
            agentOwner: agentOwner.publicKey,
            receipt: newReceiptPda,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([caller])
          .rpc()
        
        fail('Should have thrown an error')
      } catch (error) {
        expect(error.toString()).toContain('ReceiptNotAccepted')
      }
    })
  })

  describe('Agent Closure', () => {
    it('Close agent account', async () => {
      await program.methods
        .closeAgent()
        .accounts({
          owner: agentOwner.publicKey,
          agent: agentPda,
        })
        .signers([agentOwner])
        .rpc()

      const agentAccount = await program.account.agent.fetchNullable(agentPda)
      expect(agentAccount).toBeNull()
    })
  })
})
