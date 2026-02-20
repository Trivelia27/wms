"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  ArrowDownToLine,
  ArrowUpFromLine,
  Package,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
} from "lucide-react"

interface DashboardStats {
  totalInbound: number
  totalOutbound: number
  duesIn: number
  goodsReceived: number
  atpCount: number
  openOutbound: number
  shippedOutbound: number
  totalDrums: number
  totalPallets: number
  nearExpiry: number
  rejected: number
}

interface StockSummaryItem {
  itemCode: string
  description: string
  totalDrums: number
  totalPallets: number
  acceptedDrums: number
  rejectedDrums: number
  atpDrums: number
  nearExpiryCount: number
}

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [stockSummary, setStockSummary] = useState<StockSummaryItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((data) => {
        setStats(data.stats)
        setStockSummary(data.stockSummary)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading || !stats) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-muted-foreground">Loading dashboard...</div>
      </div>
    )
  }

  const statCards = [
    {
      title: "Total Drums in Stock",
      value: (stats?.totalDrums || 0).toLocaleString(),
      subtitle: `${stats?.totalPallets || 0} Pallets`,
      icon: Package,
      color: "bg-[#dd1d21]",
      textColor: "text-[#ffffff]",
    },
    {
      title: "Inbound (Dues In)",
      value: stats?.duesIn || 0,
      subtitle: `${stats?.totalInbound || 0} total inbound`,
      icon: ArrowDownToLine,
      color: "bg-[#1a1a2e]",
      textColor: "text-[#ffffff]",
    },
    {
      title: "ATP (Available)",
      value: stats?.atpCount || 0,
      subtitle: `${stats?.goodsReceived || 0} goods received`,
      icon: CheckCircle,
      color: "bg-[#16803c]",
      textColor: "text-[#ffffff]",
    },
    {
      title: "Open Outbound",
      value: stats?.openOutbound || 0,
      subtitle: `${stats?.shippedOutbound || 0} shipped`,
      icon: ArrowUpFromLine,
      color: "bg-[#2563eb]",
      textColor: "text-[#ffffff]",
    },
    {
      title: "Near Expiry (<90 days)",
      value: stats?.nearExpiry || 0,
      subtitle: "Urgent attention needed",
      icon: Clock,
      color: "bg-[#ea580c]",
      textColor: "text-[#ffffff]",
    },
    {
      title: "Rejected Stock",
      value: stats?.rejected || 0,
      subtitle: "To be disposed",
      icon: XCircle,
      color: "bg-[#1a1a2e]",
      textColor: "text-[#ffffff]",
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Shell CKB Warehouse Overview - {new Date().toLocaleDateString("en-GB", { 
              weekday: "long", year: "numeric", month: "long", day: "numeric" 
            })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-[#16803c] text-[#ffffff]">
            <TrendingUp className="mr-1 h-3 w-3" />
            Live
          </Badge>
          <Badge variant="outline" className="text-foreground border-border">
            <Clock className="mr-1 h-3 w-3" />
            {new Date().toLocaleTimeString()}
          </Badge>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.title} className={`${card.color} border-0`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-xs font-medium ${card.textColor} opacity-80`}>{card.title}</p>
                    <p className={`mt-1 text-2xl font-bold ${card.textColor}`}>{card.value}</p>
                    <p className={`mt-0.5 text-xs ${card.textColor} opacity-60`}>{card.subtitle}</p>
                  </div>
                  <Icon className={`h-8 w-8 ${card.textColor} opacity-30`} />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Pallet Conversion Info */}
      <Card className="bg-[#fbcd04]/10 border-[#fbcd04]/30">
        <CardContent className="flex items-center gap-3 p-4">
          <Package className="h-5 w-5 text-[#b8960b]" />
          <div>
            <p className="text-sm font-medium text-foreground">Pallet Conversion Rule: 1 Pallet = 4 Drums</p>
            <p className="text-xs text-muted-foreground">
              Current stock: {stats.totalDrums} drums = {stats.totalPallets} pallets + {stats.totalDrums % 4} loose drums
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Stock Summary Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg text-foreground">Stock Summary (FEFO Order)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item Code</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Total Drums</TableHead>
                <TableHead className="text-right">Pallets</TableHead>
                <TableHead className="text-right">Accepted</TableHead>
                <TableHead className="text-right">Rejected</TableHead>
                <TableHead className="text-right">ATP</TableHead>
                <TableHead className="text-center">Near Expiry</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stockSummary.map((item) => (
                <TableRow key={item.itemCode}>
                  <TableCell className="font-mono text-xs">{item.itemCode}</TableCell>
                  <TableCell className="max-w-48 truncate text-xs">{item.description}</TableCell>
                  <TableCell className="text-right font-semibold">{item.totalDrums}</TableCell>
                  <TableCell className="text-right">{item.totalPallets}</TableCell>
                  <TableCell className="text-right text-[#16803c]">{item.acceptedDrums}</TableCell>
                  <TableCell className="text-right text-[#dd1d21]">{item.rejectedDrums}</TableCell>
                  <TableCell className="text-right text-[#2563eb]">{item.atpDrums}</TableCell>
                  <TableCell className="text-center">
                    {item.nearExpiryCount > 0 ? (
                      <Badge className="bg-[#ea580c] text-[#ffffff]">{item.nearExpiryCount}</Badge>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {stockSummary.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    No stock data available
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
