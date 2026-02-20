import { NextResponse } from 'next/server'
import { getOutbound, addOutbound, updateOutboundStatus, importOutboundBulk } from '@/lib/data-store'

export async function GET() {
  return NextResponse.json(getOutbound())
}

export async function PUT(request: Request) {
  const body = await request.json()
  const record = updateOutboundStatus(body.id, body.status, {
    armadaNo: body.armadaNo,
    containerNo: body.containerNo,
    armadaType: body.armadaType,
    city: body.city,
    shippedBy: body.shippedBy,
  })
  if (!record) return NextResponse.json({ error: 'Record not found' }, { status: 404 })
  return NextResponse.json(record)
}

export async function POST(request: Request) {
  const body = await request.json()

  if (body.action === 'updateStatus') {
    const record = updateOutboundStatus(body.id, body.status)
    if (!record) return NextResponse.json({ error: 'Record not found' }, { status: 404 })
    return NextResponse.json(record)
  }

  if (body.action === 'import') {
    const records = importOutboundBulk(body.records)
    return NextResponse.json({ imported: records.length, records })
  }

  // Handle multi-product outbound
  const record = addOutbound({
    soNumber: body.soNumber || '',
    doNumber: body.doNumber || '',
    products: body.products || [],
    status: body.status || 'Open',
    destination: body.destination || '',
    armadaNo: body.armadaNo || '',
    containerNo: body.containerNo || '',
    armadaType: body.armadaType || '',
    customerCode: body.customerCode || 'WH81SIWHS',
    customerName: body.customerName || 'PT. SHELL INDONESIA',
    city: body.city || '',
    shippedBy: body.shippedBy || '',
    shippedDate: body.shippedDate || '',
    remarks: body.remarks || '',
  })

  return NextResponse.json(record)
}
