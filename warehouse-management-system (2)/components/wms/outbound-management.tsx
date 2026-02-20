"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { Card, CardContent } from "@/components/ui/card"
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
  Trash2,
  FileText,
} from "lucide-react"
import { toast } from "sonner"
import type { OutboundRecord, OutboundProduct, Product } from "@/lib/data-store"

const OUTBOUND_STATUSES = ["Open", "Picked", "Shipped"] as const

function getOutboundStatusColor(status: string) {
  switch (status) {
    case "Open": return "bg-[#2563eb] text-[#ffffff]"
    case "Picked": return "bg-[#ea580c] text-[#ffffff]"
    case "Shipped": return "bg-[#16803c] text-[#ffffff]"
    default: return "bg-muted text-muted-foreground"
  }
}

export function OutboundManagement() {
  const [records, setRecords] = useState<OutboundRecord[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewDialog, setShowNewDialog] = useState(false)
  const [showStatusDialog, setShowStatusDialog] = useState(false)
  const [showImportDialog, setShowImportDialog] = useState(false)
  const [showPicklistDialog, setShowPicklistDialog] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<OutboundRecord | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState({
    soNumber: "",
    doNumber: "",
    destination: "",
    armadaNo: "",
    containerNo: "",
    armadaType: "",
    city: "",
    status: "Open" as OutboundRecord["status"],
    shippedBy: "",
    remarks: "",
    products: [] as OutboundProduct[],
  })

  const [currentProduct, setCurrentProduct] = useState({
    itemCode: "",
    description: "",
    batchNo: "",
    expiryDate: "",
    qtyCartons: 0,
    qtyDrums: 0,
    qtyPails: 0,
    qtyPallets: 0,
  })

  const fetchRecords = useCallback(() => {
    Promise.all([
      fetch("/api/outbound").then((r) => r.json()),
      fetch("/api/products").then((r) => r.json()),
    ]).then(([outboundData, productsData]) => {
      setRecords(outboundData)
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
      setCurrentProduct((prev) => ({
        ...prev,
        itemCode: product.itemCode,
        description: product.description,
      }))
    }
  }

  const addProductToList = () => {
    if (!currentProduct.itemCode) {
      toast.error("Select a product", { description: "Please choose a product" })
      return
    }
    if (currentProduct.qtyCartons === 0 && currentProduct.qtyDrums === 0 && currentProduct.qtyPails === 0) {
      toast.error("Invalid quantity", { description: "Please enter a quantity" })
      return
    }

    const totalCartons = form.products.reduce((sum, p) => sum + (p.qtyCartons || 0), 0) + currentProduct.qtyCartons
    
    if (totalCartons < 80 && form.products.length === 0 && currentProduct.qtyCartons > 0) {
      toast.warning("Minimum cartons not met", {
        description: `Exit quantity must be minimum 80 cartons. Currently: ${totalCartons}`,
      })
    }

    const product: OutboundProduct = {
      ...currentProduct,
      bin: "",
      location: "SUB50",
    }

    setForm((prev) => ({
      ...prev,
      products: [...prev.products, product],
    }))

    setCurrentProduct({
      itemCode: "",
      description: "",
      batchNo: "",
      expiryDate: "",
      qtyCartons: 0,
      qtyDrums: 0,
      qtyPails: 0,
      qtyPallets: 0,
    })

    toast.success("Product added", { description: "Added to outbound list" })
  }

  const removeProduct = (index: number) => {
    setForm((prev) => ({
      ...prev,
      products: prev.products.filter((_, i) => i !== index),
    }))
  }

  const handleSubmitNew = async () => {
    if (!form.soNumber) {
      toast.error("Missing SO Number", { description: "Please enter SO number" })
      return
    }
    if (form.products.length === 0) {
      toast.error("No products", { description: "Please add at least one product" })
      return
    }

    const res = await fetch("/api/outbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })

    if (res.ok) {
      toast.success("Outbound created", { description: `${form.soNumber} created` })
      setShowNewDialog(false)
      resetForm()
      fetchRecords()
    } else {
      toast.error("Failed to create outbound", { description: "Please try again" })
    }
  }

  const handleStatusUpdate = async () => {
    if (!selectedRecord) return
    const res = await fetch("/api/outbound", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selectedRecord.id,
        status: form.status,
        armadaNo: form.armadaNo,
        containerNo: form.containerNo,
        armadaType: form.armadaType,
        city: form.city,
        shippedBy: form.shippedBy,
      }),
    })

    if (res.ok) {
      toast.success("Status updated", { description: `${selectedRecord.outboundNo} updated` })
      setShowStatusDialog(false)
      setSelectedRecord(null)
      fetchRecords()
    } else {
      toast.error("Failed to update", { description: "Please try again" })
    }
  }

  const openStatusDialog = (record: OutboundRecord) => {
    setSelectedRecord(record)
    setForm((prev) => ({
      ...prev,
      status: record.status,
      armadaNo: record.armadaNo || "",
      containerNo: record.containerNo || "",
      armadaType: record.armadaType || "",
      city: record.city || "",
      shippedBy: record.shippedBy || "",
    }))
    setShowStatusDialog(true)
  }

  const generatePicklist = (record: OutboundRecord) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Picklist - ${record.outboundNo}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          .header { border-bottom: 3px solid #dd1d21; padding-bottom: 10px; margin-bottom: 20px; }
          .logo { font-size: 20px; font-weight: bold; color: #dd1d21; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
          th { background: #dd1d21; color: white; }
          .total { font-weight: bold; }
          .footer { margin-top: 30px; text-align: center; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">TrianaWMS Picklist</div>
          <p><strong>${record.outboundNo}</strong> | ${new Date().toLocaleDateString()}</p>
        </div>
        
        <p><strong>Destination:</strong> ${record.destination}</p>
        <p><strong>Customer:</strong> ${record.customerName}</p>
        ${record.city ? `<p><strong>City:</strong> ${record.city}</p>` : ''}
        ${record.armadaNo ? `<p><strong>Armada:</strong> ${record.armadaNo}</p>` : ''}
        ${record.containerNo ? `<p><strong>Container:</strong> ${record.containerNo}</p>` : ''}
        
        <table>
          <thead>
            <tr>
              <th>Item Code</th>
              <th>Description</th>
              <th>Batch</th>
              <th>Expiry</th>
              <th>Qty</th>
              <th>UoM</th>
              <th>Bin</th>
              <th>Pallets</th>
            </tr>
          </thead>
          <tbody>
            ${record.products.map(p => `
              <tr>
                <td>${p.itemCode}</td>
                <td>${p.description}</td>
                <td>${p.batchNo}</td>
                <td>${p.expiryDate}</td>
                <td>${p.qtyCartons || p.qtyDrums || p.qtyPails}</td>
                <td>${p.qtyCartons ? 'Carton' : p.qtyDrums ? 'Drum' : 'Pail'}</td>
                <td>${p.bin}</td>
                <td>${p.qtyPallets}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        
        <div class="footer">
          <p>Print this document and use for warehouse picking</p>
        </div>
      </body>
      </html>
    `
    
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `picklist_${record.outboundNo}.html`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("Picklist downloaded", { description: "Ready to print or view" })
  }

  const resetForm = () => {
    setForm({
      soNumber: "",
      doNumber: "",
      destination: "",
      armadaNo: "",
      containerNo: "",
      armadaType: "",
      city: "",
      status: "Open",
      shippedBy: "",
      remarks: "",
      products: [],
    })
    setCurrentProduct({
      itemCode: "",
      description: "",
      batchNo: "",
      expiryDate: "",
      qtyCartons: 0,
      qtyDrums: 0,
      qtyPails: 0,
      qtyPallets: 0,
    })
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    // Import implementation similar to inbound
    toast.info("Import feature coming soon", { description: "Multi-product import support" })
  }

  const downloadTemplate = () => {
    const headers = "Outbound Date,Picking Date,Shipment No.,Material Description,QTY,UoM,Picked QTY,Picked Bin,Picked Pallet UID,Collected by,Ship-To Party Name,Location of the ship-to party,Customer PO No.,Truck Type,Shipment Status,Driver Name,Driver Contact,License Plate No.,Arrival Date"
    const samples = [
      "2026-02-19,2026-02-19,SH-20260001,Adv4TAX5Sc10W30SLMB_12*0.8L,12,Carton,12,BIN-A01,PALLET-001,Agus,PT ABC Jakarta,Jakarta,CUST-001,Box Truck,Open,Budi Santoso,081234567890,B-1234-XYZ,2026-02-20",
    ]
    const csv = `${headers}\n${samples.join("\n")}`
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "outbound_import_template.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const filteredRecords = records
    .filter((r) => {
      const matchesSearch =
        r.outboundNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.soNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.customerName.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesFilter = filterStatus === "all" || r.status === filterStatus
      return matchesSearch && matchesFilter
    })
    .sort((a, b) => {
      const dateA = Math.min(...a.products.map(p => new Date(p.expiryDate).getTime()))
      const dateB = Math.min(...b.products.map(p => new Date(p.expiryDate).getTime()))
      return dateA - dateB
    })

  if (loading) {
    return <div className="text-center text-muted-foreground">Loading...</div>
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Outbound Management</h2>
        <div className="flex gap-2">
          <Button onClick={() => setShowNewDialog(true)} className="bg-[#dd1d21] text-[#ffffff] hover:bg-[#c41a1e]">
            <Plus className="h-4 w-4 mr-2" />
            New Outbound
          </Button>
          <Button variant="outline" onClick={() => setShowImportDialog(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Import CSV
          </Button>
        </div>
      </div>

      {/* Search & Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search by outbound no, SO, destination..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {OUTBOUND_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Outbound No</TableHead>
                <TableHead>SO / DO</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Armada</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono font-semibold text-xs">{r.outboundNo}</TableCell>
                  <TableCell className="text-xs">{r.soNumber} / {r.doNumber}</TableCell>
                  <TableCell className="text-xs">
                    {r.products.length} product{r.products.length !== 1 ? 's' : ''}
                  </TableCell>
                  <TableCell className="text-xs">{r.destination}</TableCell>
                  <TableCell>
                    <Badge className={getOutboundStatusColor(r.status)}>{r.status}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">{r.armadaNo || '-'}</TableCell>
                  <TableCell className="text-center gap-1 flex justify-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openStatusDialog(r)}
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => generatePicklist(r)}
                      title="Download Picklist"
                    >
                      <FileText className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* New Outbound Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-slate-50 to-slate-100">
          <DialogHeader className="bg-gradient-to-r from-[#2563eb] to-[#1e40af] rounded-t-lg text-white p-6 -m-6 mb-6">
            <DialogTitle className="text-2xl font-bold text-white">New Outbound Record</DialogTitle>
            <DialogDescription className="text-blue-100 font-medium">Create multi-product shipment with FEFO automatic sorting</DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Section 1: Shipment Info */}
            <div className="bg-white rounded-lg p-4 border-l-4 border-[#2563eb]">
              <h3 className="font-bold text-foreground mb-4 text-lg">Shipment Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">SO Number</Label>
                  <Input value={form.soNumber} onChange={(e) => setForm({ ...form, soNumber: e.target.value })} placeholder="SO-20260001" className="border-2 border-gray-200 focus:border-[#2563eb]" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">DO Number</Label>
                  <Input value={form.doNumber} onChange={(e) => setForm({ ...form, doNumber: e.target.value })} placeholder="DO-20260001" className="border-2 border-gray-200 focus:border-[#2563eb]" />
                </div>
              </div>
            </div>

            {/* Section 2: Destination & Logistics */}
            <div className="bg-white rounded-lg p-4 border-l-4 border-[#ea580c]">
              <h3 className="font-bold text-foreground mb-4 text-lg">Destination & Logistics</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Destination</Label>
                  <Input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} placeholder="Jakarta" className="border-2 border-gray-200 focus:border-[#ea580c]" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">City</Label>
                  <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Jakarta" className="border-2 border-gray-200 focus:border-[#ea580c]" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Armada Type</Label>
                  <Input value={form.armadaType} onChange={(e) => setForm({ ...form, armadaType: e.target.value })} placeholder="Box Truck" className="border-2 border-gray-200 focus:border-[#ea580c]" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Remarks</Label>
                  <Input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional remarks" className="border-2 border-gray-200 focus:border-[#ea580c]" />
                </div>
              </div>
            </div>

            {/* Add Product Section */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-5 border-2 border-green-300">
              <h3 className="font-bold text-foreground mb-4 text-lg flex items-center gap-2">
                <span className="text-2xl">📦</span> Add Products to Shipment
              </h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Product</Label>
                  <Select value={currentProduct.itemCode} onValueChange={handleProductSelect}>
                    <SelectTrigger className="border-2 border-green-300 focus:border-green-500"><SelectValue placeholder="Select product" /></SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={p.itemCode}>{p.itemCode} - {p.description}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Batch No</Label>
                  <Input value={currentProduct.batchNo} onChange={(e) => setCurrentProduct({ ...currentProduct, batchNo: e.target.value })} placeholder="BATCH-0001" className="border-2 border-green-300 focus:border-green-500" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Expiry Date</Label>
                  <Input type="date" value={currentProduct.expiryDate} onChange={(e) => setCurrentProduct({ ...currentProduct, expiryDate: e.target.value })} className="border-2 border-green-300 focus:border-green-500" />
                </div>
                <div>
                  <Label className="font-semibold text-foreground mb-2 block">Quantity (Cartons)</Label>
                  <Input type="number" value={currentProduct.qtyCartons || currentProduct.qtyDrums || currentProduct.qtyPails} onChange={(e) => {
                    const val = parseInt(e.target.value) || 0
                    setCurrentProduct({ ...currentProduct, qtyCartons: val, qtyPallets: Math.floor(val / 44) })
                  }} placeholder="44" className="border-2 border-green-300 focus:border-green-500" />
                  {(currentProduct.qtyCartons || 0) >= 80 && <p className="mt-1 text-xs font-semibold text-green-700 bg-green-100 p-2 rounded">✓ Meets minimum 80 cartons</p>}
                  {(currentProduct.qtyCartons || 0) > 0 && (currentProduct.qtyCartons || 0) < 80 && <p className="mt-1 text-xs font-semibold text-orange-700 bg-orange-100 p-2 rounded">⚠ Below 80 carton minimum</p>}
                </div>
              </div>
              <Button onClick={addProductToList} className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-bold">
                <Plus className="h-4 w-4 mr-2" />
                Add Product to List
              </Button>
            </div>

            {/* Products List */}
            {form.products.length > 0 && (
              <div className="bg-white rounded-lg p-5 border-2 border-blue-200">
                <h3 className="font-bold text-foreground mb-4 text-lg flex items-center gap-2">
                  <span className="text-2xl">📋</span> Products in Shipment ({form.products.length})
                </h3>
                <div className="space-y-2">
                  {form.products.map((p, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-cyan-50 p-3 rounded border-l-4 border-blue-400 text-sm">
                      <div className="flex-1">
                        <p className="font-bold text-foreground">{p.itemCode}</p>
                        <p className="text-xs text-gray-600">{p.qtyCartons || p.qtyDrums || p.qtyPails} units | Batch: {p.batchNo} | Exp: {p.expiryDate}</p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => removeProduct(idx)} className="hover:bg-red-100">
                        <Trash2 className="h-4 w-4 text-[#dd1d21]" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 pt-6 border-t">
            <Button variant="outline" onClick={() => setShowNewDialog(false)} className="border-2">Cancel</Button>
            <Button className="bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-white font-bold hover:from-[#1e40af] hover:to-[#1e3a8a] px-6" onClick={handleSubmitNew}>
              ✓ Create Outbound
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status Update Dialog */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Outbound</DialogTitle>
            <DialogDescription>Update {selectedRecord?.outboundNo} details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as OutboundRecord["status"] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {OUTBOUND_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Armada No</Label>
              <Input value={form.armadaNo} onChange={(e) => setForm({ ...form, armadaNo: e.target.value })} />
            </div>
            <div>
              <Label>Container No</Label>
              <Input value={form.containerNo} onChange={(e) => setForm({ ...form, containerNo: e.target.value })} />
            </div>
            <div>
              <Label>Armada Type</Label>
              <Input value={form.armadaType} onChange={(e) => setForm({ ...form, armadaType: e.target.value })} />
            </div>
            <div>
              <Label>City</Label>
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <Label>Shipped By</Label>
              <Input value={form.shippedBy} onChange={(e) => setForm({ ...form, shippedBy: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStatusDialog(false)}>Cancel</Button>
            <Button className="bg-[#dd1d21]" onClick={handleStatusUpdate}>Update</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
