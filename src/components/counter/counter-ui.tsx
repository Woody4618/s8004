'use client'

import Link from 'next/link'
import { Button } from '../ui/button'

export function CounterCreate() {
  return (
    <div>
      <p>This page has been replaced by the Agent Registry.</p>
      <Link href="/agents">
        <Button>Go to Agents</Button>
      </Link>
    </div>
  )
}

export function CounterList() {
  return null
}

export function CounterCard() {
  return null
}
