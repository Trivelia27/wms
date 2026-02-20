import { NextResponse } from 'next/server'
import { getDashboardStats, getStockSummary } from '@/lib/data-store'

export async function GET() {
  return NextResponse.json({
    stats: getDashboardStats(),
    stockSummary: getStockSummary(),
  })
}
