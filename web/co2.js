// Custom page for the ESPHome web_server, served as /0.js (see web_server.js_include).
// Live data comes from the same Server-Sent Events feed (/events) the stock UI uses.
// Colour follows the on-device "Workshop CO2 Level" text sensor, so the thresholds
// live only in the device YAML (co2_warn_ppm / co2_high_ppm), shared with the LEDs.
// Used by esp8266-scd40.yaml and esp8266-mhz19.yaml; temperature/humidity tiles
// stay hidden on boards that don't publish them.

const LEVELS = {
  good: { bg: "#1b7f3b", fg: "#fff", label: "Good" },
  warn: { bg: "#f2b705", fg: "#1a1a1a", label: "Ventilate soon" },
  high: { bg: "#c62828", fg: "#fff", label: "Ventilate now" },
};
const STALE_MS = 150000; // sensor reports every 60 s

document.title = "CO₂";
document.head.insertAdjacentHTML(
  "beforeend",
  `<meta name=viewport content="width=device-width,initial-scale=1"><style id=co2css>
html,body{margin:0;height:100%}
body{font-family:system-ui,sans-serif;background:#555;color:#fff;
display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
#co2{font-size:min(38vw,45vh);font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
#unit{font-size:min(6vw,5vh);opacity:.8}
#lvl{font-size:min(7vw,6vh);font-weight:600;margin-top:2vh;min-height:1.2em}
#env{display:flex;gap:10vw;margin-top:6vh;font-size:min(8vw,7vh);font-variant-numeric:tabular-nums}
#env small{display:block;font-size:.4em;opacity:.75}
#meta{position:fixed;bottom:1em;left:0;right:0;font-size:.8em;opacity:.6}
#meta a{color:inherit}
body.lv{transition:background .6s,color .6s}
body.stale #co2,body.stale #env{opacity:.4}
</style>`
);
document.querySelector("esp-app")?.remove();
document.body.insertAdjacentHTML(
  "beforeend",
  `<div id=co2>–</div><div id=unit>ppm CO₂</div><div id=lvl></div>
<div id=env><div id=tc hidden><span id=t>–</span><small>Temperature</small></div><div id=hc hidden><span id=h>–</span><small>Humidity</small></div></div>
<div id=meta><span id=upd>connecting…</span> · <a href=# id=adv>details</a></div>`
);

const $ = (id) => document.getElementById(id);
const fmt = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "–");
let last = 0;

function setLevel(name) {
  const l = LEVELS[name];
  if (!l) return;
  document.body.classList.add("lv"); // fade only between levels, not on load
  document.body.style.background = l.bg;
  document.body.style.color = l.fg;
  $("lvl").textContent = l.label;
}

function onState(e) {
  const d = JSON.parse(e.data);
  switch (d.id) {
    case "sensor-workshop_co2": $("co2").textContent = fmt(d.value, 0); break;
    case "sensor-workshop_temperature": $("t").textContent = fmt(d.value, 1) + " °C"; $("tc").hidden = false; break;
    case "sensor-workshop_humidity": $("h").textContent = fmt(d.value, 0) + " %"; $("hc").hidden = false; break;
    case "text_sensor-workshop_co2_level": setLevel(d.value); break;
    default: return;
  }
  last = Date.now();
  document.body.classList.remove("stale");
  $("upd").textContent = "updated " + new Date(last).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const es = new EventSource("/events");
es.addEventListener("state", onState);
es.addEventListener("state_detail_all", onState);
es.onerror = () => ($("upd").textContent = "reconnecting…");

setInterval(() => {
  if (last && Date.now() - last > STALE_MS) {
    document.body.classList.add("stale");
    $("upd").textContent = "no data since " + new Date(last).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}, 10000);

// "details" swaps in the stock ESPHome UI (needs internet: loads from oi.esphome.io).
$("adv").onclick = (ev) => {
  ev.preventDefault();
  es.close(); // the ESP8266 has few SSE slots; the stock UI opens its own
  $("co2css").remove();
  document.body.removeAttribute("style");
  document.body.className = "";
  document.body.innerHTML = "<esp-app></esp-app>";
  const s = document.createElement("script");
  s.src = "https://oi.esphome.io/v3/www.js";
  document.body.append(s);
};
