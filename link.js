// Works out where to send results from the test link the member pastes in.
function parseTestLink(input) {
  const s = String(input || "").trim();
  let url;
  try { url = new URL(s); } catch { return { error: "Paste the whole test link from the website, starting https://" }; }
  const m = url.pathname.match(/^\/test\/([a-f0-9]{32})\/?$/);
  if (!m) return { error: "That isn't a test link. On the website, open the phone's test and press \"Copy test link\"." };
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !local) return { error: "The link should start https://" };
  return { origin: url.origin, token: m[1] };
}
module.exports = { parseTestLink };
