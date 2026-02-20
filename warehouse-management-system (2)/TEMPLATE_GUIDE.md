# TrianaWMS Excel Template Guide

## INBOUND Template Structure

The inbound template matches your Excel structure with the following columns:

### Column Definitions:
- **Month**: Format MM/YYYY (e.g., 02/2026)
- **PO NO**: Purchase Order number (e.g., PO-20260001)
- **Item Code**: Product code (e.g., S-550044709)
- **Inbound Order no**: Internal inbound order reference (e.g., IN-20260001)
- **QTY ORDER**: Ordered quantity (numeric)
- **Uom**: Unit of Measure - Carton, Drum, Pail, or Pallet
- **ACTUAL QTY**: Actual received quantity (numeric)
- **Pallet**: Number of pallets (calculated or manual)
- **Batch No**: Batch/Lot number (e.g., BATCH-1001)
- **Manufacture date**: Production date (YYYY-MM-DD)
- **Exp Date**: Expiration date (YYYY-MM-DD)
- **Location**: Storage location (e.g., SUB50)
- **Remarks**: Additional notes (optional)

### Example Inbound Data:
```
Month,PO NO,Item Code,Inbound Order no,QTY ORDER,Uom,ACTUAL QTY,Pallet,Batch No,Manufacture date,Exp Date,Location,Remarks
02/2026,PO-20260001,S-550044709,IN-20260001,12,Carton,12,3,BATCH-1001,2026-01-10,2027-06-15,SUB50,Received from supplier
02/2026,PO-20260002,S-550054596,IN-20260002,200,Drum,200,50,BATCH-1002,2025-06-10,2028-12-20,SUB50,Stock replenishment
```

**Notes:**
- Status defaults to "Dues In" on import
- Stock Status defaults to "Accepted" on import
- The system automatically calculates pallets (ACTUAL QTY ÷ 4 if UOM is Drum)
- You can download the template with sample data from the Import button

---

## OUTBOUND Template Structure

The outbound template includes full shipment and logistics details:

### Column Definitions:
- **Outbound Date**: Shipment date (YYYY-MM-DD)
- **Picking Date**: Date items were picked (YYYY-MM-DD)
- **Shipment No.**: Unique shipment reference (e.g., SH-20260001)
- **Material Description**: Product description/name
- **QTY**: Quantity being shipped (numeric)
- **UoM**: Unit of Measure - Carton, Drum, Pail, or Pallet
- **Picked QTY**: Actual quantity picked from warehouse
- **Picked Bin**: Source bin location
- **Picked Pallet UID**: Pallet identification number/UID
- **Collected by**: Person who collected/picked items
- **Ship-To Party Name**: Destination company name
- **Location of the ship-to party**: Destination city/address
- **Customer PO No.**: Customer's purchase order reference
- **Truck Type**: Vehicle type (Box Truck, Tanker, Flatbed, etc.)
- **Shipment Status**: Current status (Open, Picked, Shipped)
- **Driver Name**: Driver's full name
- **Driver Contact**: Driver's phone number
- **License Plate No.**: Vehicle registration plate
- **Arrival Date**: Expected/actual delivery date

### Example Outbound Data:
```
Outbound Date,Picking Date,Shipment No.,Material Description,QTY,UoM,Picked QTY,Picked Bin,Picked Pallet UID,Collected by,Ship-To Party Name,Location of the ship-to party,Customer PO No.,Truck Type,Shipment Status,Driver Name,Driver Contact,License Plate No.,Arrival Date
2026-02-19,2026-02-19,SH-20260001,Adv4TAX5Sc10W30SLMB_12*0.8L,12,Carton,12,BIN-A01,PALLET-001,Agus,PT ABC Jakarta,Jakarta,CUST-001,Box Truck,Open,Budi Santoso,081234567890,B-1234-XYZ,2026-02-20
```

**Notes:**
- Status defaults to "Open" on import
- Shipment No. is used as the SO Number
- Customer PO No. is used as the DO Number
- You can update shipment status manually via the Edit button (Open → Picked → Shipped)
- Driver information and logistics details are preserved in the remarks field

---

## Import Instructions

1. Click **Import CSV** button on Inbound or Outbound tab
2. Click **Download Template** to get the latest template with sample data
3. Fill in your data following the column structure
4. Ensure date formats are YYYY-MM-DD
5. Save as CSV file
6. Select the file to import
7. System will validate and import records
8. Status update will appear as a toast notification

---

## Key Features

### Inbound Management:
- Automatic pallet calculation (1 Pallet = 4 Drums)
- Support for multiple UOM (Carton, Drum, Pail, Pallet)
- FEFO (First Expired First Out) tracking by expiry date
- Manual status updates (Dues In → Goods Received → ATP)
- Stock status tracking (Accepted/Rejected)

### Outbound Management:
- Full shipment tracking with driver information
- Multiple status levels (Open → Picked → Shipped)
- Vehicle and logistics tracking
- Customer and destination mapping
- Export for audit trail

---

## Tips for Success

1. **Always use consistent date format**: YYYY-MM-DD
2. **Use exact UOM values**: Carton, Drum, Pail, or Pallet (case-sensitive)
3. **Keep location codes consistent**: SUB50, PF_SHELL, etc.
4. **For pallets**: Clearly specify pallet numbers or let system calculate from drums
5. **Export regularly**: Use Export button to create audit trail backups
6. **Check error messages**: Toast notifications will indicate any import issues

---

*Last Updated: 2026-02-19*
*TrianaWMS - Shell CKB Warehouse Management System*
