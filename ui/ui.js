const $ = (id) => document.getElementById(id);
let chosen = null, linkOk = false, busy = false;

function setMsg(el, text, kind) { el.textContent = text || ""; el.className = "msg" + (kind ? " " + kind : ""); }
function refreshButton() { $("go").disabled = busy || !chosen || !linkOk; }

$("link").addEventListener("input", async () => {
  const v = $("link").value.trim();
  if (!v) { linkOk = false; setMsg($("linkMsg"), ""); return refreshButton(); }
  const r = await window.cable.checkLink(v);
  linkOk = !r.error;
  setMsg($("linkMsg"), r.error || "Link looks right.", r.error ? "err" : "ok");
  refreshButton();
});

async function poll() {
  const r = await window.cable.devices();
  const list = $("devices");
  list.textContent = "";
  if (!r.devices.length) {
    const li = document.createElement("li"); li.className = "muted"; li.textContent = "No iPhone found yet. Plug one in and unlock it.";
    list.appendChild(li);
    chosen = null;
  }
  if (r.devices.length && !r.devices.some((d) => d.udid === chosen)) chosen = r.devices[0].udid;
  for (const d of r.devices) {
    const li = document.createElement("li");
    li.textContent = d.name;
    if (d.udid === chosen) li.className = "sel";
    li.addEventListener("click", () => { chosen = d.udid; poll(); });
    list.appendChild(li);
  }
  setMsg($("devMsg"), r.error || "", r.error ? "err" : "");
  refreshButton();
}

function row(title, note, status) {
  const li = document.createElement("li");
  const left = document.createElement("span"); left.textContent = title;
  if (note) { const s = document.createElement("small"); s.textContent = note; left.appendChild(s); }
  const tag = document.createElement("span"); tag.className = "tag " + status;
  tag.textContent = status === "pass" ? "Pass" : status === "fail" ? "Fail" : "Info";
  li.append(left, tag);
  return li;
}

$("go").addEventListener("click", async () => {
  busy = true; refreshButton(); $("results").textContent = "";
  setMsg($("status"), "Reading the iPhone… keep it unlocked.");
  const r = await window.cable.readAndSend(chosen, $("link").value.trim());
  busy = false; refreshButton();
  if (r.error) return setMsg($("status"), r.error, "err");
  setMsg($("status"), `Saved to the test report for ${r.item}. You can unplug it.`, "ok");
  for (const s of r.summary || []) $("results").appendChild(row(s.label, s.value, "info"));
  for (const x of r.results || []) $("results").appendChild(row(x.title, x.note, x.status));
});

poll();
setInterval(() => { if (!busy) poll(); }, 2500);
