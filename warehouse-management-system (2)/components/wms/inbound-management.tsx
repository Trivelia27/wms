"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Plus,
  Upload,
  Search,
  Edit,
  Download,
} from "lucide-react"
import { toast } from "sonner"
import type { InboundRecord, Product } from "@/lib/data-store"

const INBOUND_STATUSES = ["Dues In", "Goods Received", "Unserviceable", "Picked", "ATP"] as const
const STOCK_STATUSES = ["Accepted", "Rejected"] as const

function getStatusColor(status: string) {
  switch (status) {
    case "Dues In": return "bg-[#7c3aed] text-[#ffffff]"
    case "Goods Received": return "bg-[#2563eb] text-[#ffffff]"
    case "Unserviceable": return "bg-[#dd1d21] text-[#ffffff]"
    case "Picked": return "bg-[#ea580c] text-[#ffffff]"
    case "ATP": return "bg-[#16803c] text-[#ffffff]"
    default: return "bg-muted text-muted-foreground"
  }
}

function getStockStatusColor(status: string) {
  return status === "Accepted" 
    ? "bg-[#16803c] text-[#ffffff]" 
    : "bg-[#dd1d21] text-[#ffffff]"
}

export function InboundManagement() {
  const [records, setRecords] = useState<InboundRecord[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewDialog, setShowNewDialog] = useState(false)
  const [showStatusDialog, setShowStatusDialog] = useState(false)
  const [showImportDialog, setShowImportDialog] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<InboundRecord | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Form state
  const [form, setForm] = useState({
    orderNo: "",
    itemCode: "",
    description: "",
    batchNo: "",
    expiryDate: "",
    productionDate: "",
    qtyDrums: "",
    uom: "Drum",
    status: "Dues In" as InboundRecord["status"],
    stockStatus: "Accepted" as InboundRecord["stockStatus"],
    location: "SUB50",
    zone: "Z_SHELL",
    bin: "",
    armadaNo: "",
    containerNo: "",
    receivedBy: "",
    receivedDate: new Date().toISOString().split("T")[0],
    remarks: "",
  })

  const fetchRecords = useCallback(() => {
    Promise.all([
      fetch("/api/inbound").then((r) => r.json()),
      fetch("/api/products").then((r) => r.json()),
    ]).then(([inboundData, productsData]) => {
      setRecords(inboundData)
      setProducts(productsData)
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    fetchRecords()
  }, [fetchRecords])

  const handleProductSelect = (itemCode: string) => {
    const product = products.find((p) => p.itemCode === itemCode)
    if (product) {
      setForm((prev) => ({ ...prev, itemCode: product.itemCode, description: product.description }))
    }
  }

  const handleProductionDateChange = (date: string) => {
    setForm((prev) => {
      const prodDate = new Date(date)
      const expDate = new Date(prodDate)
      expDate.setFullYear(expDate.getFullYear() + 4)
      return {
        ...prev,
        productionDate: date,
        expiryDate: expDate.toISOString().split('T')[0],
      }
    })
  }

  const handleSubmitNew = async () => {
    if (!form.itemCode) {
      toast.error("Missing required field", { description: "Please select a product" })
      return
    }
    const res = await fetch("/api/inbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        qtyDrums: parseInt(form.qtyDrums) || 0,
      }),
    })
    if (res.ok) {
      toast.success("Inbound created", {
        description: `Created with status: ${form.status}`,
      })
      setShowNewDialog(false)
      resetForm()
      fetchRecords()
    } else {
      toast.error("Failed to create inbound", {
        description: "Please check your input and try again",
      })
    }
  }

  const handleStatusUpdate = async () => {
    if (!selectedRecord) return
    const res = await fetch("/api/inbound", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selectedRecord.id,
        status: form.status,
        stockStatus: form.stockStatus,
      }),
    })
    if (res.ok) {
      toast.success("Status updated", {
        description: `${selectedRecord.inboundNo}: ${form.status} (${form.stockStatus})`,
      })
      setShowStatusDialog(false)
      setSelectedRecord(null)
      fetchRecords()
    } else {
      toast.error("Failed to update status", {
        description: "Please try again",
      })
    }
  }

  const openStatusDialog = (record: InboundRecord) => {
    setSelectedRecord(record)
    setForm((prev) => ({
      ...prev,
      status: record.status,
      stockStatus: record.stockStatus,
    }))
    setShowStatusDialog(true)
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const text = await file.text()
    const lines = text.split("\n").filter((l) => l.trim())
    if (lines.length < 2) return

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase())
    const importRecords = lines.slice(1).map((line) => {
      const values = line.split(",").map((v) => v.trim())
      const row: Record<string, string> = {}
      headers.forEach((h, i) => { row[h] = values[i] || "" })

      // Support both new and old column names for compatibility
      const actualQty = parseInt(row["actual qty"] || row.actualqty || row.qtydrums || row.qty_drums || "0") || 0
      const pallets = parseInt(row.pallet || row.pallets || "0") || Math.floor(actualQty / 4)
      
      return {
        orderNo: row["po no"] || row.ponumber || row.po_number || "",
        itemCode: row["item code"] || row.itemcode || row.item_code || "",
        description: row["item code"] || "",
        batchNo: row["batch no"] || row.batchno || row.batch_no || "",
        expiryDate: row["exp date"] || row.expirydate || row.expiry_date || "",
        productionDate: row["manufacture date"] || row.productiondate || row.production_date || "",
        qtyDrums: actualQty,
        qtyPallets: pallets,
        status: "Dues In" as InboundRecord["status"],
        stockStatus: "Accepted" as InboundRecord["stockStatus"],
        location: row.location || "SUB50",
        zone: "Z_SHELL",
        bin: "",
        receivedBy: "",
        receivedDate: new Date().toISOString().split("T")[0],
        customerCode: "WH81SIWHS",
        customerName: "PT. SHELL INDONESIA",
        remarks: row.remarks || "",
      }
    })

    const res = await fetch("/api/inbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "import", records: importRecords }),
    })
    if (res.ok) {
      const data = await res.json()
      toast.success("Import successful", {
        description: `Imported ${data.imported} inbound records`,
      })
      setShowImportDialog(false)
      fetchRecords()
    } else {
      toast.error("Import failed", {
        description: "Please check your CSV format and try again",
      })
    }
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const downloadTemplate = () => {
    const headers = "Month,PO NO,Item Code,Inbound Order no,QTY ORDER,Uom,ACTUAL QTY,Pallet,Batch No,Manufacture date,Exp Date,Location,Remarks"
    const samples = [
      "02/2026,PO-20260001,S-550044709,IN-20260001,12,Carton,12,3,BATCH-1001,2026-01-10,2027-06-15,SUB50,Received from supplier",
      "02/2026,PO-20260002,S-550054596,IN-20260002,200,Drum,200,50,BATCH-1002,2025-06-10,2028-12-20,SUB50,Stock replenishment",
      "02/2026,PO-20260003,S-550024955,IN-20260003,20,Pail,20,5,BATCH-1003,2025-11-15,2027-08-30,SUB50,Emergency supply"
    ]
    const csv = `${headers}\n${samples.join("\n")}`
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "inbound_import_template.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportToCsv = () => {
    const headers = "Inbound No,PO Number,Item Code,Description,Batch No,Expiry Date,Qty Drums,Qty Pallets,Status,Stock Status,Location,Zone,Bin,Received By,Received Date,Remarks"
    const rows = filteredRecords.map((r) =>
      `${r.inboundNo},${r.poNumber},${r.itemCode},${r.description},${r.batchNo},${r.expiryDate},${r.qtyDrums},${r.qtyPallets},${r.status},${r.stockStatus},${r.location},${r.zone},${r.bin},${r.receivedBy},${r.receivedDate},${r.remarks}`
    )
    const csv = `${headers}\n${rows.join("\n")}`
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `inbound_export_${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const resetForm = () => {
    setForm({
      orderNo: "",
      itemCode: "",
      description: "",
      batchNo: "",
      expiryDate: "",
      productionDate: "",
      qtyDrums: "",
      uom: "Drum",
      status: "Dues In",
      stockStatus: "Accepted",
      location: "SUB50",
      zone: "Z_SHELL",
      bin: "",
      armadaNo: "",
      containerNo: "",
      receivedBy: "",
      receivedDate: new Date().toISOString().split("T")[0],
      remarks: "",
    })
  }

  const filteredRecords = records.filter((r) => {
    const matchesSearch =
      r.inboundNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.itemCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.batchNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.poNumber.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterStatus === "all" || r.status === filterStatus
    return matchesSearch && matchesFilter
  })

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-muted-foreground">Loading inbound records...</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Inbound Management</h1>
          <p className="text-sm text-muted-foreground">Manage incoming shipments and goods receiving</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowImportDialog(true)}
          >
            <Upload className="mr-1.5 h-4 w-4" /> Import CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={exportToCsv}
          >
            <Download className="mr-1.5 h-4 w-4" /> Export
          </Button>
          <Button
            size="sm"
            className="bg-[#dd1d21] text-[#ffffff] hover:bg-[#c41a1e]"
            onClick={() => { resetForm(); setShowNewDialog(true) }}
          >
            <Plus className="mr-1.5 h-4 w-4" /> New Inbound
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by inbound no, item code, description, batch, PO..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {INBOUND_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Badge variant="outline" className="text-foreground border-border shrink-0">
            {filteredRecords.length} records
          </Badge>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Inbound No</TableHead>
                <TableHead>PO Number</TableHead>
                <TableHead>Item Code</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Batch No</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead className="text-right">Drums</TableHead>
                <TableHead className="text-right">Pallets</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Zone / Bin</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs font-semibold">{r.inboundNo}</TableCell>
                  <TableCell className="text-xs">{r.orderNo}</TableCell>
                  <TableCell className="font-mono text-xs">{r.itemCode}</TableCell>
                  <TableCell className="max-w-32 truncate text-xs">{r.description}</TableCell>
                  <TableCell className="text-xs">{r.batchNo}</TableCell>
                  <TableCell className="text-xs">{r.expiryDate}</TableCell>
                  <TableCell className="text-right font-semibold">{r.qtyDrums}</TableCell>
                  <TableCell className="text-right">{r.qtyPallets}</TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(r.status)}>{r.status}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStockStatusColor(r.stockStatus)}>{r.stockStatus}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">{r.zone} / {r.bin}</TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedRecord(r)
                        setForm((prev) => ({ ...prev, status: r.status, stockStatus: r.stockStatus }))
                        setShowStatusDialog(true)
                      }}
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {filteredRecords.length === 0 && (
                <TableRow>
                  <TableCell colSpan={12} className="text-center text-muted-foreground py-8">
                    No inbound records found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* New Inbound Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-slate-50 to-slate-100">
          <DialogHeader className="bg-gradient-to-r from-[#dd1d21] to-[#c41a1e] rounded-t-lg text-white p-6 -m-6 mb-6">
            <DialogTitle className="text-2xl font-bold text-white">New Inbound Record</DialogTitle>
            <DialogDescription className="text-gray-100 font-medium">Create a new inbound shipment record. 1 Pallet = 4 Drums.</DialogDescription>
          </DialogHeader>
          
          {/* Section 1: Order & Product Info */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg p-4 border-l-4 border-[#dd1d21]">
              <h3 className="font-bold text-foreground mb-4 text-lg">Order & Product Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Order No</Label>
                  <Input value={form.orderNo} onChange={(e) => setForm({ ...form, orderNo: e.target.value })} placeholder="ORD-20260001" className="border-2 border-gray-200 focus:border-[#dd1d21]" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Product</Label>
                  <Select value={form.itemCode} onValueChange={handleProductSelect}>
                    <SelectTrigger className="border-2 border-gray-200 focus:border-[#dd1d21]"><SelectValue placeholder="Select product" /></SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={p.itemCode}>{p.itemCode} - {p.description}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Section 2: Batch & Quantity */}
            <div className="bg-white rounded-lg p-4 border-l-4 border-[#2563eb]">
              <h3 className="font-bold text-foreground mb-4 text-lg">Batch & Quantity</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Batch No</Label>
                  <Input value={form.batchNo} onChange={(e) => setForm({ ...form, batchNo: e.target.value })} placeholder="BATCH-0001" className="border-2 border-gray-200 focus:border-[#2563eb]" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Quantity</Label>
                  <Input type="number" value={form.qtyDrums} onChange={(e) => setForm({ ...form, qtyDrums: e.target.value })} placeholder="8" className="border-2 border-gray-200 focus:border-[#2563eb]" />
                  {form.qtyDrums && form.uom === "Drum" && (
                    <p className="mt-2 text-sm font-semibold text-[#2563eb] bg-blue-50 p-2 rounded">
                      ✓ {Math.floor(parseInt(form.qtyDrums) / 4)} pallets + {parseInt(form.qtyDrums) % 4} drums
                    </p>
                  )}
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Unit of Measure</Label>
                  <Select value={form.uom} onValueChange={(v) => setForm({ ...form, uom: v })}>
                    <SelectTrigger className="border-2 border-gray-200 focus:border-[#2563eb]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Carton">📦 Carton</SelectItem>
                      <SelectItem value="Drum">🛢️ Drum</SelectItem>
                      <SelectItem value="Pail">🪣 Pail</SelectItem>
                      <SelectItem value="Pallet">📫 Pallet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Section 3: Dates */}
            <div className="bg-white rounded-lg p-4 border-l-4 border-[#16803c]">
              <h3 className="font-bold text-foreground mb-4 text-lg">Dates</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Production Date</Label>
                  <Input type="date" value={form.productionDate} onChange={(e) => handleProductionDateChange(e.target.value)} className="border-2 border-gray-200 focus:border-[#16803c]" />
                  <p className="mt-2 text-xs text-gray-600 font-medium">Auto-calculates expiry +4 years</p>
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Expiry Date</Label>
                  <Input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="border-2 border-gray-200 focus:border-[#16803c]" />
                  {form.expiryDate && (
                    <p className="mt-2 text-xs font-semibold text-[#16803c] bg-green-50 p-2 rounded">
                      ✓ Valid until {new Date(form.expiryDate).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Section 4: Status & Stock */}
            <div className="bg-white rounded-lg p-4 border-l-4 border-[#ea580c]">
              <h3 className="font-bold text-foreground mb-4 text-lg">Status</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Inbound Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as InboundRecord["status"] })}>
                    <SelectTrigger className="border-2 border-gray-200 focus:border-[#ea580c]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {INBOUND_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Stock Status</Label>
                  <Select value={form.stockStatus} onValueChange={(v) => setForm({ ...form, stockStatus: v as InboundRecord["stockStatus"] })}>
                    <SelectTrigger className="border-2 border-gray-200 focus:border-[#ea580c]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STOCK_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Section 5: Location & Transport */}
            <div className="bg-white rounded-lg p-4 border-l-4 border-[#8b5cf6]">
              <h3 className="font-bold text-foreground mb-4 text-lg">Location & Transport</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Zone</Label>
                  <Select value={form.zone} onValueChange={(v) => setForm({ ...form, zone: v })}>
                    <SelectTrigger className="border-2 border-gray-200 focus:border-[#8b5cf6]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Z_SHELL">Z_SHELL (SM)</SelectItem>
                      <SelectItem value="PF_SHELL">PF_SHELL (FM)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Bin Location</Label>
                  <Input value={form.bin} onChange={(e) => setForm({ ...form, bin: e.target.value })} placeholder="CA05B01" className="border-2 border-gray-200 focus:border-[#8b5cf6]" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Armada No</Label>
                  <Input value={form.armadaNo} onChange={(e) => setForm({ ...form, armadaNo: e.target.value })} placeholder="ARM-001" className="border-2 border-gray-200 focus:border-[#8b5cf6]" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Container No</Label>
                  <Input value={form.containerNo} onChange={(e) => setForm({ ...form, containerNo: e.target.value })} placeholder="CNT-0001" className="border-2 border-gray-200 focus:border-[#8b5cf6]" />
                </div>
              </div>
            </div>

            {/* Section 6: Receiver */}
            <div className="bg-white rounded-lg p-4 border-l-4 border-[#06b6d4]">
              <h3 className="font-bold text-foreground mb-4 text-lg">Receiver Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Received By</Label>
                  <Input value={form.receivedBy} onChange={(e) => setForm({ ...form, receivedBy: e.target.value })} placeholder="Name" className="border-2 border-gray-200 focus:border-[#06b6d4]" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Received Date</Label>
                  <Input type="date" value={form.receivedDate} onChange={(e) => setForm({ ...form, receivedDate: e.target.value })} className="border-2 border-gray-200 focus:border-[#06b6d4]" />
                </div>
              </div>
            </div>

            {/* Section 7: Remarks */}
            <div className="bg-white rounded-lg p-4 border-l-4 border-gray-300">
              <Label className="font-semibold text-foreground mb-2 block">Remarks</Label>
              <Input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional remarks" className="border-2 border-gray-200 focus:border-gray-400" />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-6 border-t">
            <Button variant="outline" onClick={() => setShowNewDialog(false)} className="border-2">Cancel</Button>
            <Button className="bg-gradient-to-r from-[#dd1d21] to-[#c41a1e] text-white font-bold hover:from-[#c41a1e] hover:to-[#b01818] px-6" onClick={handleSubmitNew}>
              ✓ Create Inbound
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Status Dialog */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Status</DialogTitle>
            <DialogDescription>
              Change status for {selectedRecord?.inboundNo} - {selectedRecord?.description}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div>
              <Label>Inbound Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as InboundRecord["status"] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {INBOUND_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Stock Status</Label>
              <Select value={form.stockStatus} onValueChange={(v) => setForm({ ...form, stockStatus: v as InboundRecord["stockStatus"] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STOCK_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStatusDialog(false)}>Cancel</Button>
            <Button className="bg-[#dd1d21] text-[#ffffff] hover:bg-[#c41a1e]" onClick={handleStatusUpdate}>
              Update Status
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Import Inbound Records</DialogTitle>
            <DialogDescription>
              Upload a CSV file matching the template format. Download the template first.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <Button variant="outline" onClick={downloadTemplate}>
              <Download className="mr-1.5 h-4 w-4" /> Download CSV Template
            </Button>
            <div>
              <Label>Upload CSV File</Label>
              <Input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleImport}
                className="mt-1"
              />
            </div>
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xs font-medium text-foreground">Expected Template Columns:</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Month, PO NO, Item Code, Inbound Order no, QTY ORDER, Uom, ACTUAL QTY, Pallet, Batch No, Manufacture date, Exp Date, Location, Remarks
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowImportDialog(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
