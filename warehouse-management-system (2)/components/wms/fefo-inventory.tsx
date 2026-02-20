"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Search, Download, AlertTriangle, CheckCircle, Clock } from "lucide-react"
import type { InboundRecord } from "@/lib/data-store"
import { formatDaysAndMonths } from "@/lib/data-store"

function getDaysToExpiry(expiryDate: string): number {
  return Math.floor((new Date(expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
}

function getExpiryBadge(days: number) {
  const timeFormat = formatDaysAndMonths(days)
  if (days <= 0) return <Badge className="bg-[#1a1a2e] text-[#ffffff]">Expired</Badge>
  if (days < 30) return <Badge className="bg-[#dd1d21] text-[#ffffff]">{timeFormat}</Badge>
  if (days < 90) return <Badge className="bg-[#ea580c] text-[#ffffff]">{timeFormat}</Badge>
  if (days >= 120) return <Badge className="bg-[#dd1d21] text-[#ffffff]">🔴 {timeFormat}</Badge>
  if (days <= 180) return <Badge className="bg-[#fbcd04] text-[#1a1a2e]">{timeFormat}</Badge>
  return <Badge className="bg-[#16803c] text-[#ffffff]">{timeFormat}</Badge>
}

export function FefoInventory() {
  const [records, setRecords] = useState<InboundRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    fetch("/api/inbound")
      .then((res) => res.json())
      .then((data: InboundRecord[]) => {
        // Filter to only stock in warehouse (not Dues In), sort by FEFO
        const inStock = data
          .filter((r) => r.status !== "Dues In" && r.stockStatus === "Accepted")
          .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
        setRecords(inStock)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const exportToCsv = () => {
    const headers = "Priority,Inbound No,Item Code,Description,Batch No,Expiry Date,Days Left,Qty Drums,Qty Pallets,Status,Zone,Bin"
    const rows = filteredRecords.map((r, i) =>
      `${i + 1},${r.inboundNo},${r.itemCode},${r.description},${r.batchNo},${r.expiryDate},${getDaysToExpiry(r.expiryDate)},${r.qtyDrums},${r.qtyPallets},${r.status},${r.zone},${r.bin}`
    )
    const csv = `${headers}\n${rows.join("\n")}`
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `fefo_inventory_${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const filteredRecords = records.filter(
    (r) =>
      r.itemCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.batchNo.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const goodStock = filteredRecords.filter((r) => {
    const d = getDaysToExpiry(r.expiryDate)
    return d > 0 && d <= 120
  }).length
  const alertStock = filteredRecords.filter((r) => {
    const d = getDaysToExpiry(r.expiryDate)
    return d >= 120
  }).length

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-muted-foreground">Loading FEFO inventory...</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">FEFO Inventory</h1>
          <p className="text-sm text-muted-foreground">
            First Expired, First Out - sorted by earliest expiry date
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={exportToCsv}>
          <Download className="mr-1.5 h-4 w-4" /> Export CSV
        </Button>
      </div>

      {/* Expiry Summary - Only 2 main categories */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-[#16803c] border-0 shadow-md hover:shadow-lg transition-shadow">
          <CardContent className="flex items-center gap-4 p-6">
            <CheckCircle className="h-10 w-10 text-[#ffffff]" />
            <div>
              <p className="text-3xl font-bold text-[#ffffff]">{goodStock}</p>
              <p className="text-sm text-[#e8f5e9] font-semibold">Good Stock (≤ 120 Days)</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[#dd1d21] border-0 shadow-md hover:shadow-lg transition-shadow">
          <CardContent className="flex items-center gap-4 p-6">
            <AlertTriangle className="h-10 w-10 text-[#ffffff]" />
            <div>
              <p className="text-3xl font-bold text-[#ffffff]">{alertStock}</p>
              <p className="text-sm text-[#ffebee] font-semibold">Alert Stock (≥ 120 Days)</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by item code, description, batch..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Badge variant="outline" className="text-foreground border-border shrink-0">
            {filteredRecords.length} items
          </Badge>
        </CardContent>
      </Card>

      {/* FEFO Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-foreground">Inventory Sorted by FEFO (First Expired, First Out)</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">FEFO #</TableHead>
                <TableHead>Inbound No</TableHead>
                <TableHead>Item Code</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Batch No</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead className="text-center">Days Left</TableHead>
                <TableHead className="text-right">Drums</TableHead>
                <TableHead className="text-right">Pallets</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Location</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.map((r, i) => {
                const days = getDaysToExpiry(r.expiryDate)
                return (
                  <TableRow key={r.id} className={days <= 0 ? "bg-[#dd1d21]/5" : days <= 30 ? "bg-[#ea580c]/5" : ""}>
                    <TableCell className="text-center font-mono text-xs font-bold">{i + 1}</TableCell>
                    <TableCell className="font-mono text-xs">{r.inboundNo}</TableCell>
                    <TableCell className="font-mono text-xs">{r.itemCode}</TableCell>
                    <TableCell className="max-w-32 truncate text-xs">{r.description}</TableCell>
                    <TableCell className="text-xs">{r.batchNo}</TableCell>
                    <TableCell className="text-xs">{r.expiryDate}</TableCell>
                    <TableCell className="text-center">{getExpiryBadge(days)}</TableCell>
                    <TableCell className="text-right font-semibold">{r.qtyDrums}</TableCell>
                    <TableCell className="text-right">{r.qtyPallets}</TableCell>
                    <TableCell>
                      <Badge className={
                        r.status === "ATP" ? "bg-[#16803c] text-[#ffffff]" :
                        r.status === "Goods Received" ? "bg-[#2563eb] text-[#ffffff]" :
                        "bg-muted text-muted-foreground"
                      }>{r.status}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">{r.zone}/{r.bin}</TableCell>
                  </TableRow>
                )
              })}
              {filteredRecords.length === 0 && (
                <TableRow>
                  <TableCell colSpan={11} className="text-center text-muted-foreground py-8">
                    No inventory items found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
