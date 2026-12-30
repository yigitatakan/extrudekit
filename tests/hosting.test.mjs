import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../server.mjs'
import { blank, make } from '../src/project.js'
const env = {
  BILLING_MODE: 'polar',
  POLAR_SERVER: 'sandbox',
  PUBLIC_URL: 'https://design.example',
  POLAR_CHECKOUT_URL: 'https://sandbox.polar.sh/checkout/example',
  POLAR_PORTAL_URL: 'https://sandbox.polar.sh/example/portal',
  POLAR_ORGANIZATION_ID: 'unit-org',
  POLAR_LICENSE_BENEFIT_ID: 'unit-benefit',
}
async function listen(t, app) {
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  t.after(() => app.close())
  const remote = 'http://127.0.0.1:' + app.address().port
  return (url, data, cookie = '') =>
    fetch(
      remote + '/api/' + url,
      data
        ? {
            method: 'POST',
            body: JSON.stringify(data),
            headers: { Origin: env.PUBLIC_URL, 'Content-Type': 'application/json', Cookie: cookie },
          }
        : {},
    )
}
test('self-hosts get all tools without Polar', async (t) => {
  const call = await listen(t, createApp({}))
  assert.deepEqual(await (await call('status')).json(), {
    pro: true,
    billing: false,
    checkout: null,
    portal: null,
  })
})
test('hosted subscription gate uses Polar organization, benefit and expiry', async (t) => {
  const validate = async (url, { body }) => {
    assert.equal(url, 'https://sandbox-api.polar.sh/v1/customer-portal/license-keys/validate')
    const input = JSON.parse(body)
    return Response.json({
      ...input,
      status: input.key === 'revoked-key' ? 'revoked' : 'granted',
      benefit_id: input.key === 'other-key' ? 'wrong' : input.benefit_id,
      expires_at: input.key === 'expired-key' ? '2020-01-01T00:00:00Z' : null,
    })
  }
  const call = await listen(t, createApp(env, validate))
  const data = { action: 'analysis', project: { ...blank(), items: [make('4040')] } }
  assert.equal((await call('engineering', data)).status, 403)
  for (const key of ['revoked-key', 'other-key', 'expired-key'])
    assert.equal((await call('license', { key })).status, 403)
  const r = await call('license', { key: 'valid-key' })
  assert.equal(r.status, 200)
  const cookie = r.headers.get('set-cookie').split(';')[0]
  assert.ok((await (await call('engineering', data, cookie)).json()).Ix > 0)
  assert.equal((await call('engineering', { ...data, action: 'dxf' }, cookie)).status, 200)
})
test('incomplete hosted configuration fails closed', () =>
  assert.throws(() => createApp({ BILLING_MODE: 'polar' })))
