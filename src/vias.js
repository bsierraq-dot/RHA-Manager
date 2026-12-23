// Convierte las descargas de OpenStreetMap (vias_raw.json, ciudades_raw.json) y Natural Earth (ne_admin1.json)
// en src/base.json: datos compactos del mapa base vectorial. Ejecutar: node src/vias.js
const fs = require("fs");
const rd = f => JSON.parse(fs.readFileSync(__dirname + "/" + f, "utf8"));

// Douglas-Peucker sobre [lat,lng]; tol en grados.
function dp(p, tol) {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1;
  const st = [[0, p.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1;
    const [ax, ay] = p[a], [bx, by] = p[b], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      let t = L ? ((p[i][0] - ax) * dx + (p[i][1] - ay) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(p[i][0] - (ax + t * dx), p[i][1] - (ay + t * dy));
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
const flat = p => p.flatMap(([a, b]) => [+a.toFixed(4), +b.toFixed(4)]);

// Vías por ruta nacional
const raw = rd("vias_raw.json"), por = {};
for (const e of raw.elements) {
  const r = e.tags.ref, g = dp(e.geometry.map(n => [n.lat, n.lon]), 0.0007);
  if (g.length < 2) continue;
  const o = por[r] ||= { ref: r, nombres: {}, lineas: [], puntos: 0 };
  const nm = e.tags.name || ""; if (nm) o.nombres[nm] = (o.nombres[nm] || 0) + 1;
  o.lineas.push(flat(g)); o.puntos += g.length;
}
// Colores: ángulo áureo para separar tonos; las rutas con más tramos se reparten primero.
const orden = Object.values(por).sort((a, b) => b.puntos - a.puntos);
const vias = orden.map((o, i) => {
  const h = [210, 265, 320, 25, 185, 290, 235, 340, 200, 300, 175, 250][i % 12], l = [42, 58, 34][Math.floor(i / 12) % 3]; // sin verdes, amarillos ni rojos: esos son de los RHA
  return { ref: o.ref, nombre: Object.entries(o.nombres).sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || "", color: `hsl(${h} 72% ${l}%)`, lineas: o.lineas };
});

// Departamentos (Natural Earth 10m, solo anillos exteriores)
const deps = rd("ne_admin1.json").features.filter(f => f.properties.admin === "Colombia").map(f => {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  return { n: f.properties.name || "San Andrés y Providencia", anillos: polys.map(pl => flat(dp(pl[0].map(([x, y]) => [y, x]), 0.004))) };
});

// Ciudades
const ciudades = rd("ciudades_raw.json").elements.map(e => ({ n: e.tags["name:es"] || e.tags.name, lat: +e.lat.toFixed(4), lng: +e.lon.toFixed(4), pob: +e.tags.population || 0 }))
  .filter(c => c.n).sort((a, b) => b.pob - a.pob);

const out = { fecha: raw.osm3s.timestamp_osm_base.slice(0, 10), vias, deps, ciudades };
fs.writeFileSync(__dirname + "/base.json", JSON.stringify(out));
console.log("rutas", vias.length, "deps", deps.length, "ciudades", ciudades.length, "bytes", fs.statSync(__dirname + "/base.json").size);
