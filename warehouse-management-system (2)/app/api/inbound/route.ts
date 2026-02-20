import { NextResponse } from 'next/server'
import { getInbound, addInbound, updateInboundStatus, importInboundBulk } from '@/lib/data-store'

export async function GET() {
  return NextResponse.json(getInbound())
}

export async function PUT(request: Request) {
  const body = await request.json()
  const record = updateInboundStatus(body.id, body.status, body.stockStatus)
  if (!record) return NextResponse.json({ error: 'Record not found' }, { status: 404 })
  return NextResponse.json(record)
}

export async function POST(request: Request) {
  const body = await request.json()

  if (body.action === 'updateStatus') {
    const record = updateInboundStatus(body.id, body.status, body.stockStatus)
    if (!record) return NextResponse.json({ error: 'Record not found' }, { status: 404 })
    return NextResponse.json(record)
  }

  if (body.action === 'import') {
    const records = importInboundBulk(body.records)
    return NextResponse.json({ imported: records.length, records })
  }

  const drums = body.qtyDrums || 0
  const record = addInbound({
    orderNo: body.orderNo || '',
    itemCode: body.itemCode || '',
    description: body.description || '',
    batchNo: body.batchNo || '',
    expiryDate: body.expiryDate || '',
    productionDate: body.productionDate || '',
    qtyDrums: drums,
    qtyPallets: Math.floor(drums / 4),
    status: body.status || 'Dues In',
    stockStatus: body.stockStatus || 'Accepted',
    location: body.location || 'SUB50',
    zone: body.zone || 'Z_SHELL',
    bin: body.bin || '',
    armadaNo: body.armadaNo || '',
    containerNo: body.containerNo || '',
    receivedBy: body.receivedBy || '',
    receivedDate: body.receivedDate || new Date().toISOString().split('T')[0],
    customerCode: body.customerCode || 'WH81SIWHS',
    customerName: body.customerName || 'PT. SHELL INDONESIA',
    remarks: body.remarks || '',
  })

  return NextResponse.json(record)
}
