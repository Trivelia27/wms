"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Search, Download, ArrowDownToLine, ArrowUpFromLine, ArrowRightLeft } from "lucide-react"
import type { StockLedgerEntry } from "@/lib/data-store"

function getTransactionIcon(type: string) {
  switch (type) {
    case "IN": return <ArrowDownToLine className="h-3.5 w-3.5 text-[#16803c]" />
    case "OUT": return <ArrowUpFromLine className="h-3.5 w-3.5 text-[#dd1d21]" />
    case "ADJUST": return <ArrowRightLeft className="h-3.5 w-3.5 text-[#ea580c]" />
    default: return null
  }
}

function getTransactionColor(type: string) {
  switch (type) {
    case "IN": return "bg-[#16803c] text-[#ffffff]"
    case "OUT": return "bg-[#dd1d21] text-[#ffffff]"
    case "ADJUST": return "bg-[#ea580c] text-[#ffffff]"
    default: return "bg-muted text-muted-foreground"
  }
}

export function StockLedger() {
  const [entries, setEntries] = useState<StockLedgerEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<string>("all")

  useEffect(() => {
    fetch("/api/stock-ledger")
      .then((res) => res.json())
      .then((data) => {
        setEntries(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const exportToCsv = () => {
    const headers = "Date,Item Code,Description,Batch No,Expiry Date,Type,Reference,Qty In,Qty Out,Balance Drums,Balance Pallets,Location,Zone,Bin,Remarks"
    const rows = filteredEntries.map((e) =>
      `${e.date || ""},${e.itemCode || ""},${e.description || ""},${e.batchNo || ""},${e.expiryDate || ""},${e.transactionType || ""},${e.reference || ""},${e.qtyIn || 0},${e.qtyOut || 0},${e.balanceDrums || 0},${e.balancePallets || 0},${e.location || ""},${e.zone || ""},${e.bin || ""},${e.remarks || ""}`
    )
    const csv = `${headers}\n${rows.join("\n")}`
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `stock_ledger_${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const filteredEntries = entries.filter((e) => {
    const matchesSearch =
      (e.itemCode || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.description || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.reference || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.batchNo || "").toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterType === "all" || e.transactionType === filterType
    return matchesSearch && matchesFilter
  })

  // Compute running totals
  const totalIn = filteredEntries.reduce((sum, e) => sum + e.qtyIn, 0)
  const totalOut = filteredEntries.reduce((sum, e) => sum + e.qtyOut, 0)

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-muted-foreground">Loading stock ledger...</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Stock Ledger</h1>
          <p className="text-sm text-muted-foreground">Complete transaction history for all inventory movements</p>
        </div>
        <Button variant="outline" size="sm" onClick={exportToCsv}>
          <Download className="mr-1.5 h-4 w-4" /> Export CSV
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-[#16803c] border-0">
          <CardContent className="p-4">
            <p className="text-xs text-[#ffffff] opacity-80">Total In</p>
            <p className="text-2xl font-bold text-[#ffffff]">{totalIn.toLocaleString()}</p>
            <p className="text-xs text-[#ffffff] opacity-60">drums received</p>
          </CardContent>
        </Card>
        <Card className="bg-[#dd1d21] border-0">
          <CardContent className="p-4">
            <p className="text-xs text-[#ffffff] opacity-80">Total Out</p>
            <p className="text-2xl font-bold text-[#ffffff]">{totalOut.toLocaleString()}</p>
            <p className="text-xs text-[#ffffff] opacity-60">drums shipped</p>
          </CardContent>
        </Card>
        <Card className="bg-[#1a1a2e] border-0">
          <CardContent className="p-4">
            <p className="text-xs text-[#ffffff] opacity-80">Net Balance</p>
            <p className="text-2xl font-bold text-[#fbcd04]">{(totalIn - totalOut).toLocaleString()}</p>
            <p className="text-xs text-[#ffffff] opacity-60">drums ({Math.floor((totalIn - totalOut) / 4)} pallets)</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by item code, description, reference, batch..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="IN">Inbound (IN)</SelectItem>
              <SelectItem value="OUT">Outbound (OUT)</SelectItem>
              <SelectItem value="ADJUST">Adjustment</SelectItem>
            </SelectContent>
          </Select>
          <Badge variant="outline" className="text-foreground border-border shrink-0">
            {filteredEntries.length} entries
          </Badge>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Item Code</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Batch No</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead className="text-right">Qty In</TableHead>
                <TableHead className="text-right">Qty Out</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Remarks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEntries.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-xs">{e.date}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      {getTransactionIcon(e.transactionType)}
                      <Badge className={getTransactionColor(e.transactionType)}>
                        {e.transactionType}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold">{e.reference}</TableCell>
                  <TableCell className="font-mono text-xs">{e.itemCode}</TableCell>
                  <TableCell className="max-w-32 truncate text-xs">{e.description}</TableCell>
                  <TableCell className="text-xs">{e.batchNo}</TableCell>
                  <TableCell className="text-xs">{e.expiryDate}</TableCell>
                  <TableCell className="text-right font-semibold text-[#16803c]">
                    {e.qtyIn > 0 ? `+${e.qtyIn}` : "-"}
                  </TableCell>
                  <TableCell className="text-right font-semibold text-[#dd1d21]">
                    {e.qtyOut > 0 ? `-${e.qtyOut}` : "-"}
                  </TableCell>
                  <TableCell className="text-xs">{e.zone && e.bin ? `${e.zone}/${e.bin}` : "-"}</TableCell>
                  <TableCell className="max-w-24 truncate text-xs text-muted-foreground">{e.remarks}</TableCell>
                </TableRow>
              ))}
              {filteredEntries.length === 0 && (
                <TableRow>
                  <TableCell colSpan={11} className="text-center text-muted-foreground py-8">
                    No ledger entries found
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
