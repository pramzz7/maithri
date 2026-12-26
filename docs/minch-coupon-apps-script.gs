/**
 * ============================================================================
 *  MINCH — THE LUMINARIES | Gold Foil Scratch Card Coupon Backend
 *  Google Sheets + Google Apps Script (Free, Serverless, One-Per-Mobile)
 * ============================================================================
 *
 *  SETUP INSTRUCTIONS (5 quick steps — takes ~3 minutes):
 *  --------------------------------------------------------------------------
 *  1. Create a new Google Sheet (e.g. "Minch Coupons").
 *  2. In the menu bar click:  Extensions  ->  Apps Script
 *  3. Delete any default code in Code.gs and paste THIS ENTIRE FILE.
 *     Click the Save icon (Ctrl+S).
 *  4. Click  Deploy  ->  New deployment
 *       - Select type:       Web app
 *       - Description:       Minch Scratch Card API
 *       - Execute as:        Me (your Google account)
 *       - Who has access:    Anyone
 *     Click Deploy -> Authorize access (if Google warns "unverified app",
 *     click Advanced -> Go to [project name] (unsafe) -> Allow).
 *  5. Copy the Web app URL (ends in /exec).
 *     Open  e:\maithri\js\minch.js  and paste it into:
 *       const COUPON_API_URL = "https://script.google.com/macros/s/....../exec";
 *     Commit and push to GitHub Pages.
 *
 *  HOW STAFF REDEEM A COUPON AT THE COUNTER:
 *  --------------------------------------------------------------------------
 *  - Open this Google Sheet -> "Coupons" tab.
 *  - Option A: Find the customer's code (Ctrl+F -> MNC-XXXX), verify Status is
 *    "UNUSED" and Expires date has not passed, apply the discount % to all
 *    Minch decorative lighting items, then change Status to "REDEEMED" and note
 *    today's date in "Redeemed At".
 *  - Option B: Use the top menu  Minch Coupons -> Redeem a Code...
 *
 *  IMPORTANT:
 *  - If you edit this script later, click Deploy -> Manage deployments ->
 *    Edit (pencil icon) -> Version: New version -> Deploy (so the URL stays
 *    the same!).
 * ============================================================================
 */

var CONFIG = {
  SHEET_NAME: "Coupons",
  EXPIRY_DAYS: 30,
  TIMEZONE: "Asia/Kolkata",
  CODE_PREFIX: "MNC-",
  // Excludes ambiguous characters: 0, O, 1, I
  CODE_CHARS: "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
  // Weighted odds (must total 100)
  WEIGHTS: [
    { discount: 4, weight: 40, rarity: "COMMON" },
    { discount: 5, weight: 32, rarity: "UNCOMMON" },
    { discount: 6, weight: 18, rarity: "LUCKY" },
    { discount: 7, weight: 7,  rarity: "RARE" },
    { discount: 8, weight: 3,  rarity: "ULTRA_RARE" }
  ]
};

var HEADERS = [
  "Timestamp",
  "Name",
  "Phone",
  "Discount %",
  "Code",
  "Expires",
  "Status",
  "Redeemed At",
  "Notes"
];

/**
 * Custom spreadsheet menu for counter staff.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Minch Coupons")
    .addItem("Redeem a Code…", "menuRedeemCode")
    .addItem("Summary Stats", "menuSummaryStats")
    .addToUi();
}

/**
 * Health check endpoint (GET ?action=ping).
 * Does NOT expose any customer records.
 */
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : "ping";
  if (action === "ping") {
    return jsonResponse({
      ok: true,
      service: "minch-scratch-coupon",
      timestamp: Utilities.formatDate(new Date(), CONFIG.TIMEZONE, "yyyy-MM-dd HH:mm:ss")
    });
  }
  return jsonResponse({ ok: false, error: "Unsupported GET action." });
}

/**
 * Main POST endpoint.
 * Expects JSON string (sent with Content-Type: text/plain;charset=utf-8 to avoid
 * browser CORS preflight checks):
 *   { "action": "claim", "name": "Optional Name", "phone": "9876543210" }
 */
function doPost(e) {
  var payload;
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    payload = JSON.parse(raw);
  } catch (err) {
    return jsonResponse({ ok: false, error: "Invalid request payload." });
  }

  var action = String(payload.action || "claim").toLowerCase();
  if (action !== "claim" && action !== "check") {
    return jsonResponse({ ok: false, error: "Unknown action." });
  }

  var phone = normalizeIndianPhone(payload.phone);
  if (!phone) {
    return jsonResponse({
      ok: false,
      error: "Please enter a valid 10-digit Indian mobile number."
    });
  }

  var name = sanitizeName(payload.name);

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return jsonResponse({
      ok: false,
      error: "Server is busy. Please try again in a moment."
    });
  }

  try {
    var sheet = getOrCreateSheet();
    var data = sheet.getDataRange().getValues();
    var existingCodes = {};

    // Row 0 is headers
    for (var i = 1; i < data.length; i++) {
      var row = data[i];
      var rowPhone = normalizeIndianPhone(row[2]);
      var rowCode = String(row[4] || "").trim().toUpperCase();
      if (rowCode) existingCodes[rowCode] = true;

      if (rowPhone === phone) {
        var rowDiscount = Number(row[3]) || 4;
        var rowStatus = String(row[6] || "UNUSED").toUpperCase();
        return jsonResponse({
          ok: true,
          alreadyClaimed: true,
          name: String(row[1] || ""),
          phone: phone,
          discount: rowDiscount,
          rarity: getRarityForDiscount(rowDiscount),
          code: rowCode,
          expires: formatDateValue(row[5]),
          status: rowStatus,
          claimedAt: formatTimestampValue(row[0])
        });
      }
    }

    if (action === "check") {
      return jsonResponse({ ok: true, alreadyClaimed: false, found: false });
    }

    // New player — perform server-side weighted draw
    var draw = drawWeightedDiscount();
    var code = generateUniqueCode(existingCodes);
    var now = new Date();
    var expiresDate = new Date(now.getTime() + CONFIG.EXPIRY_DAYS * 86400000);
    var expiresStr = Utilities.formatDate(expiresDate, CONFIG.TIMEZONE, "yyyy-MM-dd");
    var timestampStr = Utilities.formatDate(now, CONFIG.TIMEZONE, "yyyy-MM-dd HH:mm:ss");

    sheet.appendRow([
      timestampStr,
      name,
      "'" + phone, // leading apostrophe keeps it strictly text
      draw.discount,
      code,
      expiresStr,
      "UNUSED",
      "",
      ""
    ]);

    return jsonResponse({
      ok: true,
      alreadyClaimed: false,
      name: name,
      phone: phone,
      discount: draw.discount,
      rarity: draw.rarity,
      code: code,
      expires: expiresStr,
      status: "UNUSED",
      claimedAt: timestampStr
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: "Could not process coupon right now. Please try again."
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Staff helper: Menu dialog to mark a coupon code as REDEEMED.
 */
function menuRedeemCode() {
  var ui = SpreadsheetApp.getUi();
  var prompt = ui.prompt(
    "Redeem Minch Coupon",
    "Enter the coupon code (e.g. MNC-AB23):",
    ui.ButtonSet.OK_CANCEL
  );
  if (prompt.getSelectedButton() !== ui.Button.OK) return;

  var codeInput = String(prompt.getResponseText() || "").trim().toUpperCase();
  if (!codeInput) return;

  var sheet = getOrCreateSheet();
  var data = sheet.getDataRange().getValues();
  var todayStr = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, "yyyy-MM-dd");

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var rowCode = String(row[4] || "").trim().toUpperCase();
    if (rowCode === codeInput) {
      var status = String(row[6] || "UNUSED").toUpperCase();
      var expires = formatDateValue(row[5]);
      var discount = row[3];
      var phone = row[2];

      if (status === "REDEEMED") {
        ui.alert(
          "Already Redeemed",
          codeInput + " (" + discount + "% off, " + phone + ") was already redeemed on " + formatDateValue(row[7]) + ".",
          ui.ButtonSet.OK
        );
        return;
      }
      if (expires && expires < todayStr) {
        ui.alert(
          "Coupon Expired",
          codeInput + " expired on " + expires + ".",
          ui.ButtonSet.OK
        );
        return;
      }

      var confirm = ui.alert(
        "Confirm Redemption",
        "Code: " + codeInput + "\n" +
        "Discount: " + discount + "% OFF (decorative lighting)\n" +
        "Phone: " + phone + "\n" +
        "Expires: " + expires + "\n\n" +
        "Mark this coupon as REDEEMED now?",
        ui.ButtonSet.YES_NO
      );
      if (confirm === ui.Button.YES) {
        var nowStr = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, "yyyy-MM-dd HH:mm");
        sheet.getRange(i + 1, 7).setValue("REDEEMED");
        sheet.getRange(i + 1, 8).setValue(nowStr);
        ui.alert("Redeemed!", codeInput + " is now marked REDEEMED.", ui.ButtonSet.OK);
      }
      return;
    }
  }

  ui.alert("Not Found", "No coupon found with code: " + codeInput, ui.ButtonSet.OK);
}

/**
 * Staff helper: Shows quick distribution & redemption counts.
 */
function menuSummaryStats() {
  var sheet = getOrCreateSheet();
  var data = sheet.getDataRange().getValues();
  var total = Math.max(0, data.length - 1);
  var redeemed = 0;
  var counts = { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 };

  for (var i = 1; i < data.length; i++) {
    var d = Number(data[i][3]);
    if (counts[d] !== undefined) counts[d]++;
    if (String(data[i][6] || "").toUpperCase() === "REDEEMED") redeemed++;
  }

  var msg =
    "Total Claimed: " + total + "\n" +
    "Redeemed: " + redeemed + "\n" +
    "Unused: " + (total - redeemed) + "\n\n" +
    "Breakdown:\n" +
    "  4% off: " + counts[4] + "\n" +
    "  5% off: " + counts[5] + "\n" +
    "  6% off: " + counts[6] + "\n" +
    "  7% off (Rare): " + counts[7] + "\n" +
    "  8% off (Ultra Rare): " + counts[8];

  SpreadsheetApp.getUi().alert("Minch Coupon Stats", msg, SpreadsheetApp.getUi().ButtonSet.OK);
}

// ============================================================================
//  Helpers
// ============================================================================

function getOrCreateSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#110f0b");
    headerRange.setFontColor("#e6be58");
    sheet.setFrozenRows(1);
    sheet.getRange("C:C").setNumberFormat("@"); // Phone as plain text
    sheet.getRange("E:E").setNumberFormat("@"); // Code as plain text
    sheet.getRange("F:F").setNumberFormat("yyyy-mm-dd");
    sheet.setColumnWidths(1, HEADERS.length, 140);
  }
  return sheet;
}

function normalizeIndianPhone(value) {
  var digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.indexOf("91") === 0) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.indexOf("0") === 0) {
    digits = digits.slice(1);
  }
  return /^[6-9]\d{9}$/.test(digits) ? digits : "";
}

function sanitizeName(value) {
  return String(value || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, 60);
}

function drawWeightedDiscount() {
  var totalWeight = 0;
  for (var i = 0; i < CONFIG.WEIGHTS.length; i++) {
    totalWeight += CONFIG.WEIGHTS[i].weight;
  }
  var r = Math.random() * totalWeight;
  var acc = 0;
  for (var j = 0; j < CONFIG.WEIGHTS.length; j++) {
    acc += CONFIG.WEIGHTS[j].weight;
    if (r < acc) return CONFIG.WEIGHTS[j];
  }
  return CONFIG.WEIGHTS[0];
}

function getRarityForDiscount(discount) {
  for (var i = 0; i < CONFIG.WEIGHTS.length; i++) {
    if (CONFIG.WEIGHTS[i].discount === discount) return CONFIG.WEIGHTS[i].rarity;
  }
  return "COMMON";
}

function generateUniqueCode(existingCodes) {
  var chars = CONFIG.CODE_CHARS;
  for (var attempt = 0; attempt < 200; attempt++) {
    var suffix = "";
    for (var i = 0; i < 4; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    var candidate = CONFIG.CODE_PREFIX + suffix;
    if (!existingCodes[candidate]) return candidate;
  }
  // Extremely unlikely fallback with 6 chars
  var fallback = "";
  for (var k = 0; k < 6; k++) {
    fallback += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return CONFIG.CODE_PREFIX + fallback;
}

function formatDateValue(val) {
  if (!val) return "";
  if (val instanceof Date) {
    return Utilities.formatDate(val, CONFIG.TIMEZONE, "yyyy-MM-dd");
  }
  return String(val).slice(0, 10);
}

function formatTimestampValue(val) {
  if (!val) return "";
  if (val instanceof Date) {
    return Utilities.formatDate(val, CONFIG.TIMEZONE, "yyyy-MM-dd HH:mm:ss");
  }
  return String(val);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
