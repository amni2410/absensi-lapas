// ============================================================
// GOOGLE APPS SCRIPT — deploy sebagai Web App
// File ini BUKAN bagian dari proyek Vite/React.
// Cara deploy:
//   1. Buka spreadsheet → Extensions → Apps Script
//   2. Paste seluruh kode ini, Save
//   3. Deploy → New deployment → Web app
//      - Execute as: Me
//      - Who has access: Anyone
//   4. Copy URL deployment → paste ke field "URL Apps Script" di aplikasi
// ============================================================

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents)
    const ss   = SpreadsheetApp.getActiveSpreadsheet()
    const sh   = ss.getSheetByName(body.sheet) || ss.insertSheet(body.sheet)

    switch (body.action) {
      case 'appendRow':
        sh.appendRow(body.values)
        break

      case 'appendRows':
        if (body.values && body.values.length > 0) {
          const lastRow = sh.getLastRow()
          sh.getRange(lastRow + 1, 1, body.values.length, body.values[0].length)
            .setValues(body.values)
        }
        break

      case 'updateRow':
        sh.getRange(body.row, 1, 1, body.values.length)
          .setValues([body.values])
        break

      case 'setRow':
        sh.getRange(body.row, 1, 1, body.values.length)
          .setValues([body.values])
        break

      case 'deleteRow':
        sh.deleteRow(body.row)
        break

      default:
        throw new Error('Unknown action: ' + body.action)
    }

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON)

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.message }))
      .setMimeType(ContentService.MimeType.JSON)
  }
}

function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok', message: 'Apps Script aktif' }))
    .setMimeType(ContentService.MimeType.JSON)
}
