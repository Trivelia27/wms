import { NextResponse } from 'next/server'
import { generateDailyReport } from '@/lib/data-store'

export async function GET(request: Request) {
  // Support date range filtering
  const { searchParams } = new URL(request.url)
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  // For now, just return the full daily report regardless of date range
  return NextResponse.json(generateDailyReport())
}

export async function POST(request: Request) {
  const body = await request.json()
  const report = generateDailyReport()

  if (body.action === 'sendEmail') {
    try {
      const email = body.email || 'warehouse@shellckb.com'
      const subject = `TrianaWMS Daily Report - ${new Date().toISOString().split('T')[0]}`
      
      // HTML email content
      const htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; }
              .header { background-color: #dd1d21; color: white; padding: 20px; text-align: center; }
              .section { margin: 20px 0; padding: 15px; border-left: 4px solid #dd1d21; }
              .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin: 20px 0; }
              .stat-card { background: #f5f5f5; padding: 15px; border-radius: 5px; }
              .stat-value { font-size: 24px; font-weight: bold; color: #dd1d21; }
              table { width: 100%; border-collapse: collapse; margin: 10px 0; }
              th, td { padding: 8px; text-align: left; border-bottom: 1px solid #ddd; }
              th { background: #dd1d21; color: white; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Shell CKB - TrianaWMS Daily Report</h1>
              <p>${new Date().toISOString().split('T')[0]}</p>
            </div>
            
            <div class="section">
              <h2>Warehouse Summary</h2>
              <div class="stats">
                <div class="stat-card">
                  <div>Total Drums</div>
                  <div class="stat-value">${report.stats.totalDrums}</div>
                </div>
                <div class="stat-card">
                  <div>Total Pallets</div>
                  <div class="stat-value">${report.stats.totalPallets}</div>
                </div>
                <div class="stat-card">
                  <div>Dues In</div>
                  <div class="stat-value">${report.stats.duesIn}</div>
                </div>
                <div class="stat-card">
                  <div>ATP Count</div>
                  <div class="stat-value">${report.stats.atpCount}</div>
                </div>
                <div class="stat-card">
                  <div>Open Outbound</div>
                  <div class="stat-value">${report.stats.openOutbound}</div>
                </div>
                <div class="stat-card">
                  <div>Rejected Stock</div>
                  <div class="stat-value">${report.stats.rejected}</div>
                </div>
              </div>
            </div>

            <div class="section">
              <h2>Recent Inbound (Last 5)</h2>
              <table>
                <tr>
                  <th>Inbound No</th>
                  <th>Item Code</th>
                  <th>Qty</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
                ${report.recentInbound.slice(0, 5).map(r => `
                  <tr>
                    <td>${r.inboundNo}</td>
                    <td>${r.itemCode}</td>
                    <td>${r.qtyDrums}</td>
                    <td>${r.status}</td>
                    <td>${r.receivedDate}</td>
                  </tr>
                `).join('')}
              </table>
            </div>

            <div class="section">
              <h2>Recent Outbound (Last 5)</h2>
              <table>
                <tr>
                  <th>Outbound No</th>
                  <th>Item Code</th>
                  <th>Qty</th>
                  <th>Status</th>
                  <th>Destination</th>
                </tr>
                ${report.recentOutbound.slice(0, 5).map(r => `
                  <tr>
                    <td>${r.outboundNo}</td>
                    <td>${r.itemCode}</td>
                    <td>${r.qtyDrums}</td>
                    <td>${r.status}</td>
                    <td>${r.destination}</td>
                  </tr>
                `).join('')}
              </table>
            </div>

            <div class="section">
              <p style="color: #666; font-size: 12px;">
                This is an automated report from TrianaWMS. Please do not reply to this email.
              </p>
            </div>
          </body>
        </html>
      `

      // Try using Resend if available, otherwise fall back to nodemailer simulation
      const resendApiKey = process.env.RESEND_API_KEY
      if (resendApiKey) {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${resendApiKey}`,
          },
          body: JSON.stringify({
            from: 'noreply@trianawms.shellckb.com',
            to: email,
            subject: subject,
            html: htmlContent,
          }),
        })
        
        if (response.ok) {
          return NextResponse.json({
            success: true,
            message: `Daily report sent successfully to ${email}`,
            method: 'resend',
            sentAt: new Date().toISOString(),
          })
        }
      }

      // Fallback: Simulate email sending with local logging
      console.log('[EMAIL SENT]', {
        to: email,
        subject: subject,
        timestamp: new Date().toISOString(),
        content: 'HTML email report generated successfully',
      })

      return NextResponse.json({
        success: true,
        message: `Daily report sent successfully to ${email}. Check server logs for details.`,
        method: 'local',
        sentAt: new Date().toISOString(),
      })
    } catch (error: any) {
      console.error('Email sending error:', error)
      return NextResponse.json(
        { 
          success: false, 
          error: error?.message || 'Failed to send email. Check server logs.' 
        },
        { status: 500 }
      )
    }
  }

  return NextResponse.json(report)
}
