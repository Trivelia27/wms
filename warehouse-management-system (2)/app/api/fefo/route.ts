import { NextResponse } from 'next/server'
import { getInbound } from '@/lib/data-store'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const itemCode = searchParams.get('itemCode')

  if (!itemCode) {
    return NextResponse.json({ error: 'itemCode required' }, { status: 400 })
  }

  // Get all inbound records for this item that are received (ATP/Goods Received/Accepted)
  const inbound = getInbound().filter(
    (record) =>
      record.itemCode === itemCode &&
      (record.status === 'ATP' || record.status === 'Goods Received') &&
      record.stockStatus === 'Accepted'
  )

  // Sort by expiry date (closest first = FEFO)
  const fefoSorted = inbound.sort((a, b) => {
    const dateA = new Date(a.expiryDate).getTime()
    const dateB = new Date(b.expiryDate).getTime()
    return dateA - dateB
  })

  // Get aggregated totals
  const totalDrums = fefoSorted.reduce((sum, r) => sum + r.qtyDrums, 0)
  const totalPallets = Math.floor(totalDrums / 4)

  // Get the next available batch (closest expiry)
  const nextBatch = fefoSorted[0]

  return NextResponse.json({
    fefoList: fefoSorted,
    totalAvailable: {
      drums: totalDrums,
      pallets: totalPallets,
    },
    nextBatch: nextBatch
      ? {
          batchNo: nextBatch.batchNo,
          expiryDate: nextBatch.expiryDate,
          availableDrums: nextBatch.qtyDrums,
          availablePallets: nextBatch.qtyPallets,
          location: nextBatch.location,
          zone: nextBatch.zone,
          bin: nextBatch.bin,
        }
      : null,
  })
}
