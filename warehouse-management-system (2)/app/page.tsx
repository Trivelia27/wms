"use client"

import { useState } from "react"
import { AppSidebar } from "@/components/wms/app-sidebar"
import { Dashboard } from "@/components/wms/dashboard"
import { InboundManagement } from "@/components/wms/inbound-management"
import { OutboundManagement } from "@/components/wms/outbound-management"
import { StockLedger } from "@/components/wms/stock-ledger"
import { FefoInventory } from "@/components/wms/fefo-inventory"
import { Reports } from "@/components/wms/reports"
import { Toaster } from "sonner"

function ActiveView({ tab }: { tab: string }) {
  switch (tab) {
    case "dashboard":
      return <Dashboard />
    case "inbound":
      return <InboundManagement />
    case "outbound":
      return <OutboundManagement />
    case "stock-ledger":
      return <StockLedger />
    case "inventory":
      return <FefoInventory />
    case "reports":
      return <Reports />
    default:
      return <Dashboard />
  }
}

export default function TrianaWMS() {
  const [activeTab, setActiveTab] = useState("dashboard")

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AppSidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6">
          <ActiveView tab={activeTab} />
        </div>
      </main>
      <Toaster />
    </div>
  )
}
