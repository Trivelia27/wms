# FEFO (First Expired First Out) Implementation Guide

## Overview
The TrianaWMS outbound management system now includes intelligent FEFO functionality that automatically prioritizes inventory based on expiry dates, minimizing waste and ensuring compliance with inventory management best practices.

## Features Implemented

### 1. Automatic FEFO Stock Selection
When creating a new outbound record, the system automatically:
- Fetches all available (ATP/Goods Received) inventory for the selected product
- Identifies the batch with the closest/earliest expiry date
- Auto-populates **Batch No** and **Expiry Date** fields with FEFO data
- Displays detailed stock information including available quantity and bin location

### 2. FEFO Information Display
In the "New Outbound" dialog, when you select a product:
- A green info box shows the **closest expiry batch** details:
  - Batch number
  - Expiry date
  - Available quantity (drums & location)
  - Current bin location
- Shows **total available inventory** for that product
- Warns if no stock is available

### 3. FEFO-Sorted Outbound Table
The outbound records table is automatically sorted by:
1. **Expiry Date** (closest/earliest first) - Primary sort
2. **Creation Date** (newest first) - Secondary sort

### 4. Expiry Date Color Coding
Visual indicators in the table show inventory urgency:
- **Red** (text + background): Expired items (days < 0)
- **Orange** (bold text): Critical - expires in < 30 days
- **Yellow**: Warning - expires in < 90 days
- **Default**: Healthy stock (90+ days)

### 5. Available Stock Summary
For each outbound, the system shows:
- Total drums available across all batches
- Total pallets available (calculated from drums)
- Per-batch availability with bin locations

## How FEFO Works

### Behind the Scenes
1. **New Endpoint**: `/api/fefo?itemCode=XXX`
   - Queries inbound records filtered by: itemCode, status (ATP/Goods Received), stockStatus (Accepted)
   - Sorts by expiryDate (earliest first)
   - Returns aggregated totals and next batch details

2. **Auto-Population Logic**
   - When product selected → Fetch FEFO data
   - Update Batch No and Expiry Date fields
   - Display stock summary for user awareness

3. **Table Sorting**
   - Records sorted by expiry date to show priority items first
   - Color-coded warnings help identify items needing urgent dispatch

## Best Practices

### For Warehouse Staff
1. **Always check the FEFO info** - Don't ignore the expiry data box
2. **Follow the suggested batch** - It's automatically selected from closest expiry
3. **Respect color coding** - Red and orange items are priority for dispatch
4. **Monitor total available** - Ensure sufficient stock before confirming outbound

### For System
- FEFO data is fetched in **real-time** for accuracy
- Only counts **Accepted** stock (Rejected stock excluded)
- Only includes **received** inventory (Dues In excluded)
- Automatically handles **pallet conversion** (4 drums = 1 pallet)

## Example Scenario

**Inventory Status:**
- Product: S-550044709
- Batch 001: Expiry 2026-02-25, 10 drums available
- Batch 002: Expiry 2026-03-15, 20 drums available
- Batch 003: Expiry 2026-04-30, 15 drums available

**User Actions:**
1. Click "New Outbound"
2. Select product S-550044709
3. System automatically:
   - Suggests Batch 001 (closest expiry: 2026-02-25)
   - Shows "10 drums available in BIN-001"
   - Displays total: 45 drums (11 pallets)
4. User can confirm or override batch if needed
5. Table sorts this outbound with closest-expiry items at top

## Technical Details

### API Endpoint: GET /api/fefo
**Query Parameters:**
- `itemCode` (required): The product item code

**Response:**
```json
{
  "fefoList": [...],                    // All available batches sorted by expiry
  "totalAvailable": {
    "drums": 45,
    "pallets": 11
  },
  "nextBatch": {
    "batchNo": "BATCH-001",
    "expiryDate": "2026-02-25",
    "availableDrums": 10,
    "availablePallets": 2,
    "location": "SUB50",
    "zone": "Z_SHELL",
    "bin": "BIN-001"
  }
}
```

### Component State
- `fefoData`: Stores FEFO information for selected product
- `loadingFefo`: Loading indicator during FEFO fetch
- Auto-update of `form.batchNo` and `form.expiryDate`

## Testing FEFO

1. **Create Inbound Records** with different expiry dates
2. **Mark as Goods Received** (to make available)
3. **Create Outbound** → Select product → Verify FEFO suggestion
4. **Check Auto-Population** → Batch and Expiry should be closest expiry
5. **View Table** → Records should sort by expiry date

## Future Enhancements

- FEFO-based auto-dispatch suggestions
- Expiry alert dashboard
- FEFO compliance reports
- Automatic rejection of expired items
- Multi-location FEFO optimization
