// Kostenloser Ein-Klick-Export: In der Google-Tabelle unter "Erweiterungen > Apps Script" einfügen,
// als Web-App bereitstellen (Ausführen als: ich, Zugriff: jeder) und die URL als SHEETS_WEBHOOK_URL setzen.
// Die URL wirkt wie ein Passwort: nicht weitergeben.
function doPost(e) {
  const rows = JSON.parse(e.postData.contents).rows;
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName('Münzapp Export') || book.insertSheet('Münzapp Export');
  const headers = Object.keys(rows[0]);
  const table = [headers].concat(rows.map((row) => headers.map((h) => row[h])));
  sheet.clearContents(); // Nur dieses Blatt wird bei jedem Export neu geschrieben.
  sheet.getRange(1, 1, table.length, headers.length).setValues(table);
  return ContentService.createTextOutput('ok');
}
