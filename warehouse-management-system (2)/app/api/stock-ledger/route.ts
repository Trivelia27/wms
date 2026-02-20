import { NextResponse } from 'next/server'
import { getStockLedger } from '@/lib/data-store'

export async function GET() {
  return NextResponse.json(getStockLedger())
}
