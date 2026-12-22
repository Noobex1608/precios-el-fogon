// Lee en la web de Tía el precio de cada producto y lo guarda en precios.json.
// Se ejecuta solo el 1 y el 15 de cada mes (.github/workflows/precios.yml).
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

/** `partes`: cuántas unidades de compra de la app trae el producto (un saco de 20 libras son 20 libras). */
const PRODUCTOS = {
  arveja: { url: 'arveja-funda-311035000.html' },
  pescado: { url: 'filetes-de-pescado-merluza-mariscos-express-454-g-280817000.html' },
  camaron: { url: 'camarones-pelados-y-desvenados-aliada-en-tu-ahorro-454-g-289602000.html' },
  arroz: { url: 'arroz-aliada-en-tu-ahorro-20-lb-259141000.html', partes: 20 },
  fideo: { url: 'fideos-bolonia-400-g-spaghetti-258742000.html' },
  lenteja: { url: 'lenteja-aliada-en-tu-ahorro-500-g-259848000.html' },
  frejol: { url: 'frejol-panamito-ta-riko-500-g-259651000.html' },
  garbanzo: { url: 'garbanzo-saboreando-500-g-252609000.html' },
  atun: { url: 'atun-lomitos-en-agua-aliada-en-tu-ahorro-180-g-a-f-259963000.html' },
  sardina: { url: 'sardinas-en-salsa-de-tomate-ta-riko-425-g-a-f-259944000.html' },
  huevo: { url: 'huevos-15-uni-251711000.html' },
  queso: { url: 'queso-fresco-aliada-en-tu-ahorro-450-g-279604000.html' },
  leche: { url: 'leche-aliada-en-tu-ahorro-tetrabrik-1-l-entera-c-339603000.html' },
  aceite: { url: 'aceite-criollo-900-ml-257468000.html' },
  achiote: { url: 'aceite-con-achiote-alesol-200-ml-257688000.html' },
  comino: { url: 'comino-molido-ta-riko-50-g-259682000.html' },
}

export function leerPrecio(html) {
  const n = Number(html.match(/product:price:amount" content="([\d.]+)"/)?.[1])
  return n > 0 ? n : null
}

/** Si el precio falta, se queda el anterior con su fecha. Si cambió más del 60 %, también, y se marca para revisar. */
export function decidir(anterior, valor, fecha) {
  if (valor === null) return anterior
  if (anterior && Math.abs(valor - anterior.valor) / anterior.valor > 0.6) return { ...anterior, revisar: true }
  return { valor, fecha }
}

async function principal() {
  const archivo = new URL('precios.json', import.meta.url)
  const { precios } = JSON.parse(readFileSync(archivo, 'utf8'))
  const fecha = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(new Date())
  let leidos = 0
  for (const [id, { url, partes = 1 }] of Object.entries(PRODUCTOS)) {
    let valor = null
    try {
      const r = await fetch(`https://www.tia.com.ec/${url}`, { headers: { 'User-Agent': 'precios-el-fogon/1.0' }, signal: AbortSignal.timeout(30_000) })
      if (r.ok) valor = leerPrecio(await r.text())
      else console.log(`${id}: respondió ${r.status}`)
    } catch (e) {
      console.log(`${id}: ${e.message}`)
    }
    if (valor !== null) { leidos++; valor = Math.round((valor / partes) * 100) / 100 }
    const antes = precios[id]
    const nuevo = decidir(antes, valor, fecha)
    if (nuevo) precios[id] = nuevo
    console.log(`${id}: ${antes?.valor ?? '-'} -> ${nuevo?.valor ?? '-'}${nuevo?.revisar ? ` (revisar: salió ${valor})` : valor === null ? ' (sin leer)' : ''}`)
    await new Promise((r) => setTimeout(r, 1500))
  }
  writeFileSync(archivo, `${JSON.stringify({ consulta: fecha, precios }, null, 2)}\n`)
  console.log(`${leidos} de ${Object.keys(PRODUCTOS).length} leídos`)
  // GitHub avisa por correo cuando el proceso falla.
  if (leidos < Object.keys(PRODUCTOS).length / 2) process.exitCode = 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await principal()
