// Files every bulk upload accepts: CSV and Excel. The API turns Excel files
// (first sheet) into CSV before reading them.
export const UPLOAD_ACCEPT =
  ".csv,.xlsx,.xlsm,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel.sheet.macroEnabled.12";

export function isUploadFile(file) {
  const name = (file?.name || "").toLowerCase();
  return /\.(csv|xlsx|xlsm|xls)$/.test(name) || file?.type === "text/csv";
}
