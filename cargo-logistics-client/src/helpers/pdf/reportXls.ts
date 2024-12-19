import { saveAs } from "file-saver";
import * as XLSX from "xlsx";

export const generateFirstReportExcel = (data: any) => {
    if (!data || !Array.isArray(data)) {
      return;
    }

    const rows: any = [];
    data.map((item) => {
      rows.push([
        item?.coordinates,
        item?.type,
        item?.monthlyCost,
        item?.cdc,
        item?.locationMqEffective,
        item?.locationFreeSpace,
        item?.locationMqBillable,
      ]);
    });

    // Add column headers
    const header = [
      "Posizione",
      "Tipo Posizione",
      "Costo Area",
      "CDC",
      "Mq effettivi area",
      "Mq effettivi area liberi",
      "Mq fatturabili area",
    ];

    // Create a new workbook
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);

    ws['!cols'] = [
      { wpx: 100 }, 
      { wpx: 150 }, 
      { wpx: 100 }, 
      { wpx: 100 },  
      { wpx: 150 },  
      { wpx: 150 },  
      { wpx: 150 }, 
    ];

    // Style the header
    // const range = XLSX.utils.decode_range(ws['!ref']!); // Get range of sheet
    // for (let C = range.s.c; C <= range.e.c; ++C) {
    //   const cell_address = XLSX.utils.encode_cell({ r: 0, c: C });
    //   if (!ws[cell_address]) continue;

    //   // Apply style to the header cell
    //   ws[cell_address].s = {
    //     fill: {
    //       patternType: "solid",
    //       fgColor: { rgb: "FFFF00" }, // Background color (yellow)
    //     },
    //     font: {
    //       bold: true, // Bold text
    //     },
    //     alignment: {
    //       horizontal: "center", // Center alignment
    //     },
    //   };
    // }

    // Add worksheet to the workbook
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");

    // Generate Excel file
    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });

    // Convert to Blob
    const blob = new Blob([excelBuffer], { type: "application/octet-stream" });

    // Trigger download
    saveAs(blob, "report.xlsx");
};

export const generateSecondReportExcel = (data: any) => {
  if (!data || !Array.isArray(data)) {
    return;
  }
  
  const rows: any = [];
  data.map((item) => {
    rows.push([
      item.coordinates,
      item.type,
      item.palletCode,
      item.cdc,
      item.departmentName,
      item.society,
      item.palletMqEffective,
      item.palletMqBillable,
      item.warehouseName,
    ]);
  });

  // Add column headers
  const header = [
    "Posizione",
    "Tipo Posizione",
    "Bancale ID",
    "CDC",
    "Dipartimento",
    "Società",
    "Mq effettivi",
    "Mq fatturabili",
    "Magazzino",
  ];

  // Create a new workbook
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);

  ws['!cols'] = [
    { wpx: 100 }, 
    { wpx: 150 }, 
    { wpx: 100 }, 
    { wpx: 100 }, 
    { wpx: 150 }, 
    { wpx: 150 }, 
    { wpx: 150 }, 
  ];

  // Add worksheet to the workbook
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1");

  // Generate Excel file
  const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });

  // Convert to Blob
  const blob = new Blob([excelBuffer], { type: "application/octet-stream" });

  // Trigger download
  saveAs(blob, "report.xlsx");
};
