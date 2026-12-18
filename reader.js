// Talks to an iPhone over the cable through Apple's own USB service (usbmuxd on a Mac, Apple Mobile Device Service on Windows).
const { utilities } = require("appium-ios-device");
const { PlistService } = require("appium-ios-device/build/lib/plist-service");

const DIAG = "com.apple.mobile.diagnostics_relay";

function friendly(e) {
  const m = String((e && e.message) || e);
  if (/pair record/i.test(m)) return "The iPhone hasn't trusted this computer yet. Unlock it and tap Trust. On a Mac you may need to click the iPhone in Finder once.";
  if (/ENOENT|ECONNREFUSED|usbmuxd|27015/i.test(m)) return process.platform === "win32"
    ? "Apple's USB service isn't running. Install \"Apple Devices\" from the Microsoft Store, open it once, then try again."
    : "Can't reach Apple's USB service. Unplug the iPhone, plug it back in and try again.";
  if (/PasswordProtected|locked/i.test(m)) return "Unlock the iPhone and try again.";
  return m;
}

async function listDevices() {
  const udids = await utilities.getConnectedDevices();
  const out = [];
  for (const udid of udids) {
    let name = "iPhone";
    try { name = await utilities.getDeviceName(udid); } catch { /* not trusted yet */ }
    out.push({ udid, name });
  }
  return out;
}

async function safe(fn) { try { return await fn(); } catch { return undefined; } }

async function readIphone(udid) {
  const lockdown = await utilities.startLockdownSession(udid);
  const raw = {};
  try {
    raw.info = await lockdown.getValue({});
    raw.disk = await safe(() => lockdown.getValue({ Domain: "com.apple.disk_usage" }));
    raw.battery = await safe(() => lockdown.getValue({ Domain: "com.apple.mobile.battery" }));
    raw.fmip = await safe(() => lockdown.getValue({ Domain: "com.apple.fmip" }));
    const svc = await safe(() => lockdown.startService(DIAG));
    if (svc && svc.Port) {
      const socket = svc.EnableServiceSSL ? await utilities.connectPortSSL(udid, svc.Port) : await utilities.connectPort(udid, svc.Port);
      const ps = new PlistService(socket);
      try {
        raw.ioreg = await safe(() => ps.sendPlistAndReceive({ Request: "IORegistry", EntryClass: "IOPMPowerSource" }, 10000));
        if (!raw.ioreg || raw.ioreg.Status !== "Success") raw.ioreg = await safe(() => ps.sendPlistAndReceive({ Request: "IORegistry", EntryName: "AppleSmartBattery" }, 10000));
        await safe(() => ps.sendPlistAndReceive({ Request: "Goodbye" }, 2000));
      } finally { ps.close(); }
    }
  } finally {
    lockdown.close();
  }
  // Only send what the report needs: drop anything that identifies the owner (phone number, names, Wi-Fi addresses).
  const keep = ["ProductType", "ModelNumber", "RegionInfo", "ProductVersion", "SerialNumber", "InternationalMobileEquipmentIdentity",
    "InternationalMobileEquipmentIdentity2", "ActivationState", "SIMStatus", "DeviceColor", "DeviceEnclosureColor"];
  raw.info = Object.fromEntries(keep.filter((k) => raw.info && raw.info[k] != null).map((k) => [k, raw.info[k]]));
  if (raw.ioreg) raw.ioreg = JSON.parse(JSON.stringify(raw.ioreg, (k, v) => (typeof v === "object" && v && v.type === "Buffer" ? undefined : v)));
  return raw;
}

async function send(origin, token, raw) {
  const res = await fetch(`${origin}/api/phone-test/${token}/cable`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ platform: "ios", raw }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `The website said no (${res.status})`);
  return j;
}

module.exports = { listDevices, readIphone, send, friendly };
