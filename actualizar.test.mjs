import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decidir, leerPrecio } from './actualizar.mjs'

test('lee el precio y rechaza páginas sin precio', () => {
  assert.equal(leerPrecio('<meta property="product:price:amount" content="0.79"/>'), 0.79)
  assert.equal(leerPrecio('<html>Acceso denegado</html>'), null)
  assert.equal(leerPrecio('product:price:amount" content="0"'), null)
})
test('conserva el anterior si falta o cambia demasiado', () => {
  const antes = { valor: 1, fecha: '2026-12-01' }
  assert.deepEqual(decidir(antes, 1.2, '2026-12-15'), { valor: 1.2, fecha: '2026-12-15' })
  assert.deepEqual(decidir(antes, null, '2026-12-15'), antes)
  assert.deepEqual(decidir(antes, 9, '2026-12-15'), { ...antes, revisar: true })
  assert.deepEqual(decidir({ ...antes, revisar: true }, 1.1, '2026-12-15'), { valor: 1.1, fecha: '2026-12-15' })
})
