// In-memory data store simulating MySQL database for TrianaWMS
// In production, replace with actual MySQL connection

export interface Product {
  id: string
  itemCode: string
  description: string
  category: string
  packaging: string
  uom: string
  cartonPerPallet?: number // 36/44/48 for cartons
  pailPerPallet?: number   // 24 for pails
  drumPerPallet?: number   // 4 for drums
  litersPerUnit?: number   // Liters per carton/pail/drum
}

export interface PalletAllocation {
  palletNo: number
  location: string
  bin: string
  qtyCartons?: number
  qtyDrums?: number
  qtyPails?: number
}

export interface InboundRecord {
  id: string
  inboundNo: string
  orderNo: string               // Changed from poNumber
  itemCode: string
  description: string
  batchNo: string
  expiryDate: string
  productionDate: string
  qtyDrums?: number             // For drum-based items
  qtyCartons?: number           // For carton-based items
  qtyPails?: number             // For pail-based items
  qtyPallets: number
  status: 'Dues In' | 'Goods Received' | 'Unserviceable' | 'Picked' | 'ATP'
  stockStatus: 'Accepted' | 'Rejected'
  location: string
  zone: string
  bin: string
  armadaNo?: string
  containerNo?: string
  palletAllocation?: PalletAllocation[]
  receivedBy: string
  receivedDate: string
  createdAt: string
  updatedAt: string
  customerCode: string
  customerName: string
  remarks: string
}

export interface OutboundProduct {
  itemCode: string
  description: string
  batchNo: string
  expiryDate: string
  qtyCartons?: number
  qtyDrums?: number
  qtyPails?: number
  qtyPallets: number
  bin: string
  location: string
}

export interface OutboundRecord {
  id: string
  outboundNo: string
  soNumber: string
  doNumber: string
  products: OutboundProduct[]    // Multi-product support
  status: 'Open' | 'Picked' | 'Shipped'
  destination: string
  armadaNo?: string
  containerNo?: string
  armadaType?: string
  customerCode: string
  customerName: string
  city?: string
  shippedBy: string
  shippedDate: string
  picklist?: string              // HTML picklist content
  createdAt: string
  updatedAt: string
  remarks: string
}

export interface StockLedgerEntry {
  id: string
  date: string
  itemCode: string
  description: string
  batchNo: string
  expiryDate: string
  transactionType: 'IN' | 'OUT' | 'ADJUST'
  reference: string
  qtyIn: number
  qtyOut: number
  balanceDrums: number
  balancePallets: number
  location: string
  zone: string
  bin: string
  remarks: string
}

export interface StockSummary {
  itemCode: string
  description: string
  totalDrums: number
  totalPallets: number
  acceptedDrums: number
  rejectedDrums: number
  atpDrums: number
  nearExpiryCount: number
}

// Helper Functions
export function calculateExpiryDate(productionDate: string): string {
  const date = new Date(productionDate)
  date.setFullYear(date.getFullYear() + 4)
  return date.toISOString().split('T')[0]
}

export function calculatePalletQty(qty: number, unitPerPallet: number): { pallets: number; remainder: number } {
  return {
    pallets: Math.floor(qty / unitPerPallet),
    remainder: qty % unitPerPallet,
  }
}

export function calculateAutoLocation(palletIndex: number, zone: string = 'Z_SHELL'): string {
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']
  const cols = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10']
  const rowIndex = Math.floor(palletIndex / cols.length) % rows.length
  const colIndex = palletIndex % cols.length
  return `${zone.substring(2, 3)}${rows[rowIndex]}${cols[colIndex]}`
}

export function formatDaysAndMonths(days: number): string {
  const months = Math.floor(days / 30)
  const remainingDays = days % 30
  if (months === 0) return `${days}d`
  if (remainingDays === 0) return `${months}m`
  return `${months}m ${remainingDays}d`
}

// Generate unique IDs
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}

function generateInboundNo(): string {
  const count = dataStore.inbound.length + 1
  return `INB-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(count).padStart(4, '0')}`
}

function generateOutboundNo(): string {
  const count = dataStore.outbound.length + 1
  return `OUT-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(count).padStart(4, '0')}`
}

// Sample Shell products based on the uploaded data
const sampleProducts: Product[] = [
  { id: '1', itemCode: 'S-550044709', description: 'Adv4TAX5Sc10W30SLMB_12*0.8L', category: 'Motorcycle Oil', packaging: '12*0.8L', uom: 'Carton', cartonPerPallet: 48, litersPerUnit: 0.8 },
  { id: '2', itemCode: 'S-550044845', description: 'Spirax S2 G 80W-90_12*1L', category: 'Gear Oil', packaging: '12*1L', uom: 'Carton', cartonPerPallet: 44, litersPerUnit: 12 },
  { id: '3', itemCode: 'S-550049044', description: 'Advanc4TAX320W50SGMA_12*1L', category: 'Motorcycle Oil', packaging: '12*1L', uom: 'Carton', cartonPerPallet: 44, litersPerUnit: 12 },
  { id: '4', itemCode: 'S-550053783', description: 'RimR5E10W40CI4228.3_12*1L', category: 'Diesel Oil', packaging: '12*1L', uom: 'Carton', cartonPerPallet: 44, litersPerUnit: 12 },
  { id: '5', itemCode: 'S-550054596', description: 'HinoGEO15W40CI4DH1_1*200L', category: 'Diesel Oil', packaging: '1*200L', uom: 'Drum', drumPerPallet: 4, litersPerUnit: 200 },
  { id: '6', itemCode: 'S-550056224', description: 'IAGO DEO 15W-40 CI4_1*209L', category: 'Diesel Oil', packaging: '1*209L', uom: 'Drum', drumPerPallet: 4, litersPerUnit: 209 },
  { id: '7', itemCode: 'S-550056225', description: 'IAGO DEO 15W-40 CI4_12*1L', category: 'Diesel Oil', packaging: '12*1L', uom: 'Carton', cartonPerPallet: 44, litersPerUnit: 12 },
  { id: '8', itemCode: 'S-550062285', description: 'Gadus S3 V460DM 2_1*770kg', category: 'Grease', packaging: '1*770kg', uom: 'Drum', drumPerPallet: 4, litersPerUnit: 1 },
  { id: '9', itemCode: 'S-550062460', description: 'Advan4TAX710W40SNMA2_12*1L', category: 'Motorcycle Oil', packaging: '12*1L', uom: 'Carton', cartonPerPallet: 44, litersPerUnit: 12 },
  { id: '10', itemCode: 'S-550062464', description: 'Adv4TAX7Sc10W30SNMB_12*0.8L', category: 'Motorcycle Oil', packaging: '12*0.8L', uom: 'Carton', cartonPerPallet: 48, litersPerUnit: 0.8 },
  { id: '11', itemCode: 'S-550066882', description: 'HelixUltraAH0W20SPC5_12*1L', category: 'Passenger Car Oil', packaging: '12*1L', uom: 'Carton', cartonPerPallet: 44, litersPerUnit: 12 },
  { id: '12', itemCode: 'S-550070613', description: 'HlxHX610W40SP_12*1L', category: 'Passenger Car Oil', packaging: '12*1L', uom: 'Carton', cartonPerPallet: 44, litersPerUnit: 12 },
  { id: '13', itemCode: 'S-550071396', description: 'HelixUltraECT5W30_4*4L', category: 'Passenger Car Oil', packaging: '4*4L', uom: 'Carton', cartonPerPallet: 36, litersPerUnit: 16 },
  { id: '14', itemCode: 'S-550071397', description: 'HelixHX515W40SNCF_4*4L', category: 'Passenger Car Oil', packaging: '4*4L', uom: 'Carton', cartonPerPallet: 36, litersPerUnit: 16 },
  { id: '15', itemCode: 'S-550076636', description: 'Helix Eco Plus 5W-30_12*0.5L', category: 'Passenger Car Oil', packaging: '12*0.5L', uom: 'Carton', cartonPerPallet: 48, litersPerUnit: 6 },
  { id: '16', itemCode: 'S-550077499', description: 'HlxUltSQ0W20dexos_4*4L', category: 'Passenger Car Oil', packaging: '4*4L', uom: 'Carton', cartonPerPallet: 36, litersPerUnit: 16 },
  { id: '17', itemCode: 'S-550038021', description: 'Helix HX320W50SLCF_4*4L', category: 'Passenger Car Oil', packaging: '4*4L', uom: 'Carton', cartonPerPallet: 36, litersPerUnit: 16 },
  { id: '18', itemCode: 'S-550024955', description: 'Corena S4 R 46_1*20L', category: 'Industrial Oil', packaging: '1*20L', uom: 'Pail', pailPerPallet: 24, litersPerUnit: 20 },
  { id: '19', itemCode: 'S-550027049', description: 'Gadus S2 V100 2_1*18kg', category: 'Grease', packaging: '1*18kg', uom: 'Pail', pailPerPallet: 24, litersPerUnit: 1 },
  { id: '20', itemCode: 'S-550045087', description: 'Tellus S2 VX 68_1*209L', category: 'Hydraulic Oil', packaging: '1*209L', uom: 'Drum', drumPerPallet: 4, litersPerUnit: 209 },
  { id: '21', itemCode: 'S-550077345', description: 'Adv4TAX520W40SLMA2_12*0.8L', category: 'Motorcycle Oil', packaging: '12*0.8L', uom: 'Carton', cartonPerPallet: 48, litersPerUnit: 0.8 },
  { id: '22', itemCode: 'S-550062632', description: 'KawaFulSyn10W40SNMA2_12*1L', category: 'Motorcycle Oil', packaging: '12*1L', uom: 'Carton', cartonPerPallet: 44, litersPerUnit: 12 },
  { id: '23', itemCode: 'S-550075616', description: 'ShellCoolELCHDRTU Y_1*205L', category: 'Coolant', packaging: '1*205L', uom: 'Drum', drumPerPallet: 4, litersPerUnit: 205 },
  { id: '24', itemCode: 'S-550042880', description: 'Turbo S4 GX 46_1*209L', category: 'Industrial Oil', packaging: '1*209L', uom: 'Drum', drumPerPallet: 4, litersPerUnit: 209 },
]

// Generate sample inbound data
function generateSampleInbound(): InboundRecord[] {
  const zones = ['Z_SHELL', 'PF_SHELL']
  const statuses: InboundRecord['status'][] = ['Dues In', 'Goods Received', 'ATP', 'Picked', 'Unserviceable']
  const records: InboundRecord[] = []

  for (let i = 0; i < 25; i++) {
    const product = sampleProducts[i % sampleProducts.length]
    const status = statuses[i % statuses.length]
    const monthOffset = Math.floor(Math.random() * 6)
    const expiry = new Date()
    expiry.setMonth(expiry.getMonth() + 12 + monthOffset)
    const prod = new Date()
    prod.setMonth(prod.getMonth() - monthOffset)
    const received = new Date()
    received.setDate(received.getDate() - Math.floor(Math.random() * 30))

    // Calculate quantities based on UOM
    let qtyCartons = 0, qtyDrums = 0, qtyPails = 0, qtyPallets = 0
    
    if (product.cartonPerPallet) {
      qtyCartons = Math.floor(Math.random() * 88) + 44 // 44-132 cartons
      qtyPallets = Math.floor(qtyCartons / product.cartonPerPallet)
    } else if (product.pailPerPallet) {
      qtyPails = Math.floor(Math.random() * 48) + 24 // 24-72 pails
      qtyPallets = Math.floor(qtyPails / product.pailPerPallet)
    } else {
      qtyDrums = Math.floor(Math.random() * 20) + 4 // 4-24 drums
      qtyPallets = Math.floor(qtyDrums / 4)
    }

    // Auto-calculate locations for pallets if not Dues In
    const palletAllocation: PalletAllocation[] = []
    if (status !== 'Dues In') {
      for (let p = 0; p < qtyPallets; p++) {
        const row = ['A', 'B', 'C', 'D', 'E'][p % 5]
        const col = String((Math.floor(p / 5) % 10) + 1).padStart(2, '0')
        palletAllocation.push({
          palletNo: p + 1,
          location: 'SUB50',
          bin: `C${row}${col}B0${p + 1}`,
        })
      }
    }

    records.push({
      id: generateId(),
      inboundNo: `INB-2026${String(Math.floor(Math.random() * 2) + 1).padStart(2, '0')}-${String(i + 1).padStart(4, '0')}`,
      orderNo: `ORD-${2026}${String(i + 1).padStart(5, '0')}`,
      itemCode: product.itemCode,
      description: product.description,
      batchNo: `BATCH-${String(Math.floor(Math.random() * 9000) + 1000)}`,
      expiryDate: expiry.toISOString().split('T')[0],
      productionDate: prod.toISOString().split('T')[0],
      qtyDrums: qtyDrums > 0 ? qtyDrums : undefined,
      qtyCartons: qtyCartons > 0 ? qtyCartons : undefined,
      qtyPails: qtyPails > 0 ? qtyPails : undefined,
      qtyPallets,
      status,
      stockStatus: status === 'Unserviceable' ? 'Rejected' : 'Accepted',
      location: 'SUB50',
      zone: zones[Math.floor(Math.random() * zones.length)],
      bin: status === 'Dues In' ? 'TBD' : `CA${String(i).padStart(2, '0')}B01`,
      armadaNo: `ARM-${String(i + 1).padStart(3, '0')}`,
      containerNo: `CNT-${String(i + 1).padStart(4, '0')}`,
      palletAllocation: palletAllocation.length > 0 ? palletAllocation : undefined,
      receivedBy: ['Agus', 'Budi', 'Candra', 'Dewi'][Math.floor(Math.random() * 4)],
      receivedDate: received.toISOString().split('T')[0],
      createdAt: received.toISOString(),
      updatedAt: received.toISOString(),
      customerCode: 'WH81SIWHS',
      customerName: 'PT. SHELL INDONESIA',
      remarks: '',
    })
  }
  return records
}

// Generate sample outbound data
function generateSampleOutbound(): OutboundRecord[] {
  const statuses: OutboundRecord['status'][] = ['Open', 'Picked', 'Shipped']
  const records: OutboundRecord[] = []
  const destinations = ['Jakarta', 'Surabaya', 'Semarang', 'Bandung', 'Medan', 'Makassar']
  const armadaTypes = ['Box Truck', 'Tanker', 'Flatbed', 'Container Truck']
  const cities = ['Jakarta', 'Jawa Barat', 'Jawa Timur', 'Jawa Tengah', 'Sumatera', 'Kalimantan']

  for (let i = 0; i < 20; i++) {
    const status = statuses[i % statuses.length]
    const created = new Date()
    created.setDate(created.getDate() - Math.floor(Math.random() * 15))

    // Multi-product: 1-3 products per outbound
    const productCount = Math.floor(Math.random() * 3) + 1
    const products: OutboundProduct[] = []
    let totalCartons = 0

    for (let p = 0; p < productCount; p++) {
      const product = sampleProducts[(i * 3 + p) % sampleProducts.length]
      const expiry = new Date()
      expiry.setMonth(expiry.getMonth() + 6 + Math.floor(Math.random() * 12))

      let qtyCartons = 0, qtyDrums = 0, qtyPails = 0, qtyPallets = 0

      if (product.cartonPerPallet) {
        qtyCartons = Math.floor(Math.random() * 44) + 20
        totalCartons += qtyCartons
        qtyPallets = Math.floor(qtyCartons / product.cartonPerPallet)
      } else if (product.pailPerPallet) {
        qtyPails = Math.floor(Math.random() * 24) + 12
        qtyPallets = Math.floor(qtyPails / product.pailPerPallet)
      } else {
        qtyDrums = Math.floor(Math.random() * 8) + 4
        qtyPallets = Math.floor(qtyDrums / 4)
      }

      products.push({
        itemCode: product.itemCode,
        description: product.description,
        batchNo: `BATCH-${String(Math.floor(Math.random() * 9000) + 1000)}`,
        expiryDate: expiry.toISOString().split('T')[0],
        qtyCartons: qtyCartons > 0 ? qtyCartons : undefined,
        qtyDrums: qtyDrums > 0 ? qtyDrums : undefined,
        qtyPails: qtyPails > 0 ? qtyPails : undefined,
        qtyPallets,
        bin: `CA${String(i).padStart(2, '0')}B01`,
        location: 'SUB50',
      })
    }

    // Check 80 cartons minimum rule (if has cartons)
    if (totalCartons < 80 && totalCartons > 0) {
      products[0].qtyCartons = (products[0].qtyCartons || 0) + (80 - totalCartons)
    }

    records.push({
      id: generateId(),
      outboundNo: `OUT-2026${String(Math.floor(Math.random() * 2) + 1).padStart(2, '0')}-${String(i + 1).padStart(4, '0')}`,
      soNumber: `SO-${2026}${String(i + 1).padStart(5, '0')}`,
      doNumber: `DO-${2026}${String(i + 1).padStart(5, '0')}`,
      products,
      status,
      destination: destinations[Math.floor(Math.random() * destinations.length)],
      armadaNo: `ARM-${String(i + 1).padStart(3, '0')}`,
      containerNo: `CNT-${String(i + 1).padStart(4, '0')}`,
      armadaType: armadaTypes[Math.floor(Math.random() * armadaTypes.length)],
      customerCode: 'WH81SIWHS',
      customerName: 'PT. SHELL INDONESIA',
      city: cities[Math.floor(Math.random() * cities.length)],
      shippedBy: status === 'Shipped' ? ['Agus', 'Budi', 'Candra'][Math.floor(Math.random() * 3)] : '',
      shippedDate: status === 'Shipped' ? created.toISOString().split('T')[0] : '',
      createdAt: created.toISOString(),
      updatedAt: created.toISOString(),
      remarks: '',
    })
  }
  return records
}

// Generate stock ledger from inbound/outbound
function generateStockLedger(inbound: InboundRecord[], outbound: OutboundRecord[]): StockLedgerEntry[] {
  const entries: StockLedgerEntry[] = []

  inbound.filter(r => r.status !== 'Dues In').forEach(r => {
    entries.push({
      id: generateId(),
      date: r.receivedDate,
      itemCode: r.itemCode,
      description: r.description,
      batchNo: r.batchNo,
      expiryDate: r.expiryDate,
      transactionType: 'IN',
      reference: r.inboundNo,
      qtyIn: r.qtyDrums,
      qtyOut: 0,
      balanceDrums: r.qtyDrums,
      balancePallets: r.qtyPallets,
      location: r.location,
      zone: r.zone,
      bin: r.bin,
      remarks: `Received - ${r.status}`,
    })
  })

  outbound.filter(r => r.status === 'Shipped').forEach(r => {
    entries.push({
      id: generateId(),
      date: r.shippedDate,
      itemCode: r.itemCode,
      description: r.description,
      batchNo: r.batchNo,
      expiryDate: r.expiryDate,
      transactionType: 'OUT',
      reference: r.outboundNo,
      qtyIn: 0,
      qtyOut: r.qtyDrums,
      balanceDrums: 0,
      balancePallets: 0,
      location: '',
      zone: '',
      bin: '',
      remarks: `Shipped to ${r.destination}`,
    })
  })

  return entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

// Initialize data store
const sampleInbound = generateSampleInbound()
const sampleOutbound = generateSampleOutbound()
const sampleLedger = generateStockLedger(sampleInbound, sampleOutbound)

export const dataStore = {
  products: sampleProducts,
  inbound: sampleInbound,
  outbound: sampleOutbound,
  stockLedger: sampleLedger,
}

// CRUD Operations
export function getProducts() {
  return dataStore.products
}

export function getInbound() {
  return dataStore.inbound.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export function getOutbound() {
  return dataStore.outbound.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export function getStockLedger() {
  return dataStore.stockLedger.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

export function addInbound(data: Omit<InboundRecord, 'id' | 'inboundNo' | 'createdAt' | 'updatedAt'>): InboundRecord {
  const record: InboundRecord = {
    ...data,
    id: generateId(),
    inboundNo: generateInboundNo(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  dataStore.inbound.push(record)

  // Add to stock ledger if received
  if (record.status !== 'Dues In') {
    const qty = record.qtyDrums || record.qtyCartons || record.qtyPails || 0
    dataStore.stockLedger.push({
      id: generateId(),
      date: record.receivedDate || new Date().toISOString().split('T')[0],
      itemCode: record.itemCode,
      description: record.description,
      batchNo: record.batchNo,
      expiryDate: record.expiryDate,
      transactionType: 'IN',
      reference: record.inboundNo,
      qtyIn: qty,
      qtyOut: 0,
      balanceDrums: record.qtyDrums || 0,
      balancePallets: record.qtyPallets,
      location: record.location,
      zone: record.zone,
      bin: record.bin,
      remarks: `Received - ${record.status}`,
    })
  }

  return record
}

export function addOutbound(data: Omit<OutboundRecord, 'id' | 'outboundNo' | 'createdAt' | 'updatedAt'>): OutboundRecord {
  const record: OutboundRecord = {
    ...data,
    id: generateId(),
    outboundNo: generateOutboundNo(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  dataStore.outbound.push(record)

  if (record.status === 'Shipped') {
    // Create ledger entries for each product in the shipment
    record.products.forEach(product => {
      const qty = product.qtyDrums || product.qtyCartons || product.qtyPails || 0
      dataStore.stockLedger.push({
        id: generateId(),
        date: record.shippedDate || new Date().toISOString().split('T')[0],
        itemCode: product.itemCode,
        description: product.description,
        batchNo: product.batchNo,
        expiryDate: product.expiryDate,
        transactionType: 'OUT',
        reference: record.outboundNo,
        qtyIn: 0,
        qtyOut: qty,
        balanceDrums: product.qtyDrums || 0,
        balancePallets: product.qtyPallets,
        location: product.location,
        zone: '',
        bin: product.bin,
        remarks: `Shipped to ${record.destination}`,
      })
    })
  }

  return record
}

export function updateInboundStatus(id: string, status: InboundRecord['status'], stockStatus?: InboundRecord['stockStatus']): InboundRecord | null {
  const record = dataStore.inbound.find(r => r.id === id)
  if (!record) return null
  
  const oldStatus = record.status
  record.status = status
  if (stockStatus) record.stockStatus = stockStatus
  record.updatedAt = new Date().toISOString()

  // Add to ledger when status changes to received states
  if (oldStatus === 'Dues In' && status !== 'Dues In') {
    dataStore.stockLedger.push({
      id: generateId(),
      date: new Date().toISOString().split('T')[0],
      itemCode: record.itemCode,
      description: record.description,
      batchNo: record.batchNo,
      expiryDate: record.expiryDate,
      transactionType: 'IN',
      reference: record.inboundNo,
      qtyIn: record.qtyDrums,
      qtyOut: 0,
      balanceDrums: record.qtyDrums,
      balancePallets: record.qtyPallets,
      location: record.location,
      zone: record.zone,
      bin: record.bin,
      remarks: `Status changed to ${status}`,
    })
  }

  return record
}

export function updateOutboundStatus(id: string, status: OutboundRecord['status'], updates?: Partial<OutboundRecord>): OutboundRecord | null {
  const record = dataStore.outbound.find(r => r.id === id)
  if (!record) return null

  record.status = status
  if (updates) {
    if (updates.armadaNo) record.armadaNo = updates.armadaNo
    if (updates.containerNo) record.containerNo = updates.containerNo
    if (updates.armadaType) record.armadaType = updates.armadaType
    if (updates.city) record.city = updates.city
    if (updates.shippedBy) record.shippedBy = updates.shippedBy
  }
  record.updatedAt = new Date().toISOString()

  if (status === 'Shipped') {
    record.shippedDate = new Date().toISOString().split('T')[0]
    // Create ledger entries for each product in the shipment
    record.products.forEach(product => {
      const qty = product.qtyDrums || product.qtyCartons || product.qtyPails || 0
      dataStore.stockLedger.push({
        id: generateId(),
        date: record.shippedDate,
        itemCode: product.itemCode,
        description: product.description,
        batchNo: product.batchNo,
        expiryDate: product.expiryDate,
        transactionType: 'OUT',
        reference: record.outboundNo,
        qtyIn: 0,
        qtyOut: qty,
        balanceDrums: product.qtyDrums || 0,
        balancePallets: product.qtyPallets,
        location: product.location,
        zone: '',
        bin: product.bin,
        remarks: `Shipped to ${record.destination}`,
      })
    })
  }

  return record
}

export function importInboundBulk(records: Omit<InboundRecord, 'id' | 'inboundNo' | 'createdAt' | 'updatedAt'>[]): InboundRecord[] {
  return records.map(data => addInbound(data))
}

export function importOutboundBulk(records: Omit<OutboundRecord, 'id' | 'outboundNo' | 'createdAt' | 'updatedAt'>[]): OutboundRecord[] {
  return records.map(data => addOutbound(data))
}

export function getStockSummary(): StockSummary[] {
  const summary: Record<string, StockSummary> = {}

  dataStore.inbound.forEach(r => {
    if (r.status === 'Dues In') return
    if (!summary[r.itemCode]) {
      summary[r.itemCode] = {
        itemCode: r.itemCode,
        description: r.description,
        totalDrums: 0,
        totalPallets: 0,
        acceptedDrums: 0,
        rejectedDrums: 0,
        atpDrums: 0,
        nearExpiryCount: 0,
      }
    }
    summary[r.itemCode].totalDrums += r.qtyDrums
    summary[r.itemCode].totalPallets += r.qtyPallets
    if (r.stockStatus === 'Accepted') summary[r.itemCode].acceptedDrums += r.qtyDrums
    if (r.stockStatus === 'Rejected') summary[r.itemCode].rejectedDrums += r.qtyDrums
    if (r.status === 'ATP') summary[r.itemCode].atpDrums += r.qtyDrums

    // Near expiry: within 90 days
    const daysToExpiry = (new Date(r.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    if (daysToExpiry <= 90 && daysToExpiry > 0) summary[r.itemCode].nearExpiryCount++
  })

  // Subtract outbound shipped
  dataStore.outbound.forEach(r => {
    if (r.status !== 'Shipped') return
    r.products.forEach(product => {
      if (summary[product.itemCode]) {
        const qty = product.qtyDrums || product.qtyCartons || product.qtyPails || 0
        summary[product.itemCode].totalDrums -= qty
        summary[product.itemCode].totalPallets -= product.qtyPallets
        summary[product.itemCode].acceptedDrums -= qty
      }
    })
  })

  return Object.values(summary).filter(s => s.totalDrums > 0)
}

export function getDashboardStats() {
  const totalInbound = dataStore.inbound.length
  const totalOutbound = dataStore.outbound.length
  const duesIn = dataStore.inbound.filter(r => r.status === 'Dues In').length
  const goodsReceived = dataStore.inbound.filter(r => r.status === 'Goods Received').length
  const atpCount = dataStore.inbound.filter(r => r.status === 'ATP').length
  const openOutbound = dataStore.outbound.filter(r => r.status === 'Open').length
  const shippedOutbound = dataStore.outbound.filter(r => r.status === 'Shipped').length
  
  // Calculate inbound drums (handle both old and new structure)
  const inboundDrums = dataStore.inbound
    .filter(r => r.status !== 'Dues In')
    .reduce((sum, r) => sum + (r.qtyDrums || 0), 0)

  // Calculate outbound drums from multi-product structure
  const outboundDrums = dataStore.outbound
    .filter(r => r.status === 'Shipped')
    .reduce((sum, r) => {
      return sum + r.products.reduce((pSum, p) => pSum + (p.qtyDrums || 0), 0)
    }, 0)

  const totalDrums = Math.max(0, inboundDrums - outboundDrums)
  const totalPallets = Math.floor(totalDrums / 4)

  const nearExpiry = dataStore.inbound.filter(r => {
    const daysToExpiry = (new Date(r.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    return daysToExpiry <= 90 && daysToExpiry > 0
  }).length

  const rejected = dataStore.inbound.filter(r => r.stockStatus === 'Rejected').length

  return {
    totalInbound,
    totalOutbound,
    duesIn,
    goodsReceived,
    atpCount,
    openOutbound,
    shippedOutbound,
    totalDrums,
    totalPallets,
    nearExpiry,
    rejected,
  }
}

export function generateDailyReport() {
  const today = new Date().toISOString().split('T')[0]
  const stats = getDashboardStats()
  const summary = getStockSummary()

  // Add liter calculations to stock summary
  const summaryWithLiters = summary.map((item) => {
    const product = sampleProducts.find((p) => p.itemCode === item.itemCode)
    const litersPerUnit = product?.litersPerUnit || 1
    const totalLiters = item.totalDrums * litersPerUnit
    return {
      ...item,
      litersPerUnit,
      totalLiters,
    }
  })

  return {
    date: today,
    warehouse: 'Shell CKB Warehouse',
    generatedAt: new Date().toISOString(),
    stats,
    stockSummary: summaryWithLiters.slice(0, 20),
    recentInbound: dataStore.inbound.slice(0, 10),
    recentOutbound: dataStore.outbound.slice(0, 10),
  }
}
