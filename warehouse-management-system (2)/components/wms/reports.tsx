"use client"

import { useEffect, useState, useRef } from "react"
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
import { Mail, FileText, Download, CheckCircle, Printer } from "lucide-react"
import { toast } from "sonner"

interface ReportData {
  date: string
  warehouse: string
  generatedAt: string
  stats: {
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
  stockSummary: Array<{
    itemCode: string
    description: string
    totalDrums: number
    totalPallets: number
    acceptedDrums: number
    rejectedDrums: number
    atpDrums: number
    nearExpiryCount: number
    litersPerUnit?: number
    totalLiters?: number
  }>
  recentInbound: Array<{
    inboundNo: string
    itemCode: string
    description: string
    qtyDrums: number
    status: string
    receivedDate: string
  }>
  recentOutbound: Array<{
    outboundNo: string
    itemCode: string
    description: string
    qtyDrums: number
    status: string
    destination: string
  }>
}

export function Reports() {
  const [report, setReport] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showEmailDialog, setShowEmailDialog] = useState(false)
  const [email, setEmail] = useState("warehouse@shellckb.com")
  const [emailSent, setEmailSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [dateFrom, setDateFrom] = useState(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0])
  const reportRef = useRef<HTMLDivElement>(null)

  const fetchReport = () => {
    fetch(`/api/report?from=${dateFrom}&to=${dateTo}`)
      .then((res) => res.json())
      .then((data) => {
        setReport(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchReport()
  }, [])

  const handleSendEmail = async () => {
    setSending(true)
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sendEmail", email }),
      })
      const data = await res.json()
      
      if (res.ok && data.success) {
        toast.success(`Report sent to ${email}`, {
          description: `Sent at ${new Date().toLocaleTimeString()}`,
        })
        setEmailSent(true)
        setTimeout(() => {
          setEmailSent(false)
          setShowEmailDialog(false)
        }, 1500)
      } else {
        toast.error("Failed to send report", {
          description: data.error || "Check your email address and try again",
        })
      }
    } catch (error: any) {
      toast.error("Error sending report", {
        description: error.message || "Please try again",
      })
    }
    setSending(false)
  }

  const handleExportPdf = () => {
    if (!reportRef.current || !report) return

    // Generate a printable HTML for PDF export
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>TrianaWMS Daily Report - ${report.date}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; padding: 40px; color: #1a1a2e; font-size: 12px; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #dd1d21; padding-bottom: 16px; margin-bottom: 24px; }
          .logo { font-size: 24px; font-weight: bold; color: #dd1d21; }
          .logo span { color: #fbcd04; }
          .subtitle { font-size: 11px; color: #666; }
          h2 { font-size: 16px; margin: 20px 0 10px; color: #1a1a2e; border-bottom: 1px solid #eee; padding-bottom: 6px; }
          .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
          .stat-card { background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 6px; padding: 12px; }
          .stat-value { font-size: 22px; font-weight: bold; color: #dd1d21; }
          .stat-label { font-size: 10px; color: #666; margin-top: 2px; }
          table { width: 100%; border-collapse: collapse; margin: 10px 0 20px; font-size: 11px; }
          th { background: #1a1a2e; color: white; padding: 8px 6px; text-align: left; }
          td { padding: 6px; border-bottom: 1px solid #eee; }
          tr:nth-child(even) { background: #f8f9fa; }
          .footer { margin-top: 30px; text-align: center; color: #999; font-size: 10px; border-top: 1px solid #eee; padding-top: 10px; }
          .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; }
          .badge-green { background: #16803c; color: white; }
          .badge-red { background: #dd1d21; color: white; }
          .badge-blue { background: #2563eb; color: white; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="logo">Triana<span>WMS</span></div>
            <div class="subtitle">Shell CKB Warehouse Management System</div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: bold;">Daily Warehouse Report</div>
            <div class="subtitle">Date: ${report.date}</div>
            <div class="subtitle">Generated: ${new Date(report.generatedAt).toLocaleString()}</div>
          </div>
        </div>

        <h2>Warehouse Summary</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">${report.stats.totalDrums}</div>
            <div class="stat-label">Total Drums (${report.stats.totalPallets} Pallets)</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${report.stats.totalInbound}</div>
            <div class="stat-label">Inbound Records (${report.stats.duesIn} Dues In)</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${report.stats.totalOutbound}</div>
            <div class="stat-label">Outbound Records (${report.stats.shippedOutbound} Shipped)</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${report.stats.nearExpiry}</div>
            <div class="stat-label">Near Expiry Items (90 days)</div>
          </div>
        </div>

        <h2>Stock Summary</h2>
        <table>
          <thead>
            <tr>
              <th>Item Code</th>
              <th>Description</th>
              <th style="text-align:right">Drums</th>
              <th style="text-align:right">Pallets</th>
              <th style="text-align:right">Accepted</th>
              <th style="text-align:right">Rejected</th>
              <th style="text-align:right">ATP</th>
            </tr>
          </thead>
          <tbody>
            ${report.stockSummary.map((s) => `
              <tr>
                <td>${s.itemCode}</td>
                <td>${s.description}</td>
                <td style="text-align:right;font-weight:bold">${s.totalDrums}</td>
                <td style="text-align:right">${s.totalPallets}</td>
                <td style="text-align:right;color:#16803c">${s.acceptedDrums}</td>
                <td style="text-align:right;color:#dd1d21">${s.rejectedDrums}</td>
                <td style="text-align:right;color:#2563eb">${s.atpDrums}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <h2>Recent Inbound Activity</h2>
        <table>
          <thead>
            <tr><th>Inbound No</th><th>Item Code</th><th>Description</th><th>Drums</th><th>Status</th><th>Date</th></tr>
          </thead>
          <tbody>
            ${report.recentInbound.map((r) => `
              <tr>
                <td>${r.inboundNo}</td>
                <td>${r.itemCode}</td>
                <td>${r.description}</td>
                <td>${r.qtyDrums}</td>
                <td><span class="badge badge-blue">${r.status}</span></td>
                <td>${r.receivedDate}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <h2>Recent Outbound Activity</h2>
        <table>
          <thead>
            <tr><th>Outbound No</th><th>Item Code</th><th>Description</th><th>Drums</th><th>Status</th><th>Destination</th></tr>
          </thead>
          <tbody>
            ${report.recentOutbound.map((r) => `
              <tr>
                <td>${r.outboundNo}</td>
                <td>${r.itemCode}</td>
                <td>${r.description}</td>
                <td>${r.qtyDrums}</td>
                <td><span class="badge ${r.status === 'Shipped' ? 'badge-green' : 'badge-blue'}">${r.status}</span></td>
                <td>${r.destination}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <div class="footer">
          <p>TrianaWMS - Shell CKB Warehouse Management System</p>
          <p>1 Pallet = 4 Drums | FEFO (First Expired, First Out) Policy</p>
          <p>Report generated automatically by TrianaWMS</p>
        </div>
      </body>
      </html>
    `

    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(printContent)
      printWindow.document.close()
      printWindow.print()
    }
  }

  if (loading || !report) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-muted-foreground">Generating report...</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Date Range Selector */}
      <Card className="bg-muted/50">
        <CardContent className="p-4">
          <div className="flex items-end gap-4">
            <div>
              <Label className="text-xs">From Date</Label>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-40" />
            </div>
            <div>
              <Label className="text-xs">To Date</Label>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-40" />
            </div>
            <Button size="sm" onClick={fetchReport} className="bg-[#dd1d21]">
              Generate Report
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Daily Reports</h1>
          <p className="text-sm text-muted-foreground">
            Period: {dateFrom} to {dateTo} | Generated: {new Date(report.generatedAt).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportPdf}>
            <Printer className="mr-1.5 h-4 w-4" /> Print / Export PDF
          </Button>
          <Button
            size="sm"
            className="bg-[#dd1d21] text-[#ffffff] hover:bg-[#c41a1e]"
            onClick={() => { setEmailSent(false); setShowEmailDialog(true) }}
          >
            <Mail className="mr-1.5 h-4 w-4" /> Send Report
          </Button>
        </div>
      </div>

      {/* Report Preview */}
      <div ref={reportRef}>
        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Total Drums</p>
              <p className="text-2xl font-bold text-foreground">{report.stats.totalDrums}</p>
              <p className="text-xs text-muted-foreground">{report.stats.totalPallets} pallets</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Inbound Records</p>
              <p className="text-2xl font-bold text-foreground">{report.stats.totalInbound}</p>
              <p className="text-xs text-muted-foreground">{report.stats.duesIn} dues in</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Outbound Records</p>
              <p className="text-2xl font-bold text-foreground">{report.stats.totalOutbound}</p>
              <p className="text-xs text-muted-foreground">{report.stats.shippedOutbound} shipped</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Near Expiry</p>
              <p className="text-2xl font-bold text-[#ea580c]">{report.stats.nearExpiry}</p>
              <p className="text-xs text-muted-foreground">within 90 days</p>
            </CardContent>
          </Card>
        </div>

        {/* Stock Summary */}
        <Card className="mt-4">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-foreground">
              <FileText className="h-4 w-4" /> Stock Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item Code</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Drums</TableHead>
                  <TableHead className="text-right">Pallets</TableHead>
                  <TableHead className="text-right">Liters</TableHead>
                  <TableHead className="text-right">Accepted</TableHead>
                  <TableHead className="text-right">Rejected</TableHead>
                  <TableHead className="text-right">ATP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.stockSummary.map((s) => (
                  <TableRow key={s.itemCode}>
                    <TableCell className="font-mono text-xs">{s.itemCode}</TableCell>
                    <TableCell className="max-w-40 truncate text-xs">{s.description}</TableCell>
                    <TableCell className="text-right font-semibold">{s.totalDrums}</TableCell>
                    <TableCell className="text-right">{s.totalPallets}</TableCell>
                    <TableCell className="text-right text-[#16803c] font-semibold">{s.totalLiters?.toLocaleString() || '-'} L</TableCell>
                    <TableCell className="text-right text-[#16803c]">{s.acceptedDrums}</TableCell>
                    <TableCell className="text-right text-[#dd1d21]">{s.rejectedDrums}</TableCell>
                    <TableCell className="text-right text-[#2563eb]">{s.atpDrums}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-foreground">Recent Inbound</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Drums</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.recentInbound.slice(0, 8).map((r) => (
                    <TableRow key={r.inboundNo}>
                      <TableCell className="font-mono text-xs">{r.inboundNo}</TableCell>
                      <TableCell className="max-w-24 truncate text-xs">{r.description}</TableCell>
                      <TableCell className="text-right text-xs">{r.qtyDrums}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs text-foreground border-border">{r.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-foreground">Recent Outbound</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Drums</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.recentOutbound.slice(0, 8).map((r) => (
                    <TableRow key={r.outboundNo}>
                      <TableCell className="font-mono text-xs">{r.outboundNo}</TableCell>
                      <TableCell className="max-w-24 truncate text-xs">{r.description}</TableCell>
                      <TableCell className="text-right text-xs">{r.qtyDrums}</TableCell>
                      <TableCell>
                        <Badge className={r.status === "Shipped" ? "bg-[#16803c] text-[#ffffff]" : "bg-[#2563eb] text-[#ffffff]"}>
                          {r.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Email Dialog */}
      <Dialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send Daily Report</DialogTitle>
            <DialogDescription>
              Send the current warehouse report via email.
            </DialogDescription>
          </DialogHeader>
          {emailSent ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <CheckCircle className="h-12 w-12 text-[#16803c]" />
              <p className="text-sm font-medium text-foreground">Report sent successfully!</p>
              <p className="text-xs text-muted-foreground">Sent to {email}</p>
            </div>
          ) : (
            <>
              <div>
                <Label>Recipient Email</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="warehouse@shellckb.com"
                  className="mt-1"
                />
              </div>
              <div className="rounded-lg bg-muted p-3">
                <p className="text-xs text-muted-foreground">
                  Report includes: warehouse summary, stock levels, inbound/outbound activity, and FEFO alerts for {report.date}.
                </p>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowEmailDialog(false)}>Cancel</Button>
                <Button
                  className="bg-[#dd1d21] text-[#ffffff] hover:bg-[#c41a1e]"
                  onClick={handleSendEmail}
                  disabled={sending}
                >
                  <Mail className="mr-1.5 h-4 w-4" />
                  {sending ? "Sending..." : "Send Report"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
