import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

const useSearchResults = () => {
  const generateExcel = (data) => {
    if (!data || !Array.isArray(data)) {
      return;
    }
    const rows = [];
    data.map((type) => {
      type.storageObject.map((el) => {
        rows.push([
          el.quantity,
          type.eanCode,
          el.name,
          type.description,
          el.pallet.location.warehouse.name,
          el.pallet.location.coordinates,
          el.pallet.code,
        ]);
      });
    });

    // Add column headers
    const header = [
      "Quantità",
      "ID Oggetto",
      "ID Istanza",
      "Descrizione",
      "Magazzino",
      "Posizione",
      "Bancale",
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
    saveAs(blob, "data.xlsx");
  };

  return { generateExcel };
};

export default useSearchResults;
