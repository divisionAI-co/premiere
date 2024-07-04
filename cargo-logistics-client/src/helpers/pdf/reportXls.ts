import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export const generateReportExcel = (data: any) => {
    if (!data || !Array.isArray(data)) {
      return;
    }

    const rows = [];
    data.map((type) => {
      type.storageObject.map((el) => {
        rows.push([
          el.code,
          el.department,
          el.cdc,
          type.location.warehouse.name,
          el.pallet.location.warehouse.name,
          el.pallet.location.coordinates,
          el.pallet.code,
        ]);
      });
    });

    // Add column headers
    const header = [
      "ID bancale",
      "Dipartimento",
      "CDC",
      "Magazzino",
      "Posizione",
      "Tipo",
      "Mq occupati",
    ];

    // Create a new workbook
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);

    // Add worksheet to the workbook
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");

    // Generate Excel file
    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });

    // Convert to Blob
    const blob = new Blob([excelBuffer], { type: "application/octet-stream" });

    // Trigger download
    saveAs(blob, "report.xlsx");
};
