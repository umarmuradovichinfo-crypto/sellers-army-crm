// amoCRM «Двухфакторная аутентификация»: autentifikator ilovasi (TOTP) — yoqish, kirishda kod, qayta ishlatib bo'lmaydi,
// o'chirish, administrator tiklashi.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { req, ok, admin, userWithRole } from './lib.mjs';

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32decode(s) {
  let bits = 0, val = 0; const out = [];
  for (const c of s.toUpperCase()) { const i = B32.indexOf(c); if (i < 0) continue; val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
}
function totp(secret, offset = 0) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + offset));
  const h = createHmac('sha1', b32decode(secret)).update(msg).digest();
  const o = h[h.length - 1] & 15;
  return String((((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, '0');
}
const PASS = 'qa-test-Passw0rd!';
const loginRaw = (email, code) => req('POST', '/auth/login', { email, password: PASS, ...(code ? { code } : {}) });

describe('Ikki bosqichli kirish (amoCRM)', () => {
  test('yoqish → kirishda kod so`raladi, noto`g`ri/takroriy kod rad, to`g`ri kod bilan kiradi, o`chirish', async () => {
    const S = await userWithRole('sotuvchi');
    assert.equal((await ok('GET', '/auth/2fa', undefined, S.token, 200)).enabled, false);
    const st = await ok('POST', '/auth/2fa/setup', undefined, S.token, 200);
    assert.match(st.secret, /^[A-Z2-7]{32}$/);
    assert.ok(st.otpauth.startsWith('otpauth://totp/'));
    // yoqilmaguncha kirish oddiy
    assert.equal((await loginRaw(S.email)).status, 200);
    assert.equal((await req('POST', '/auth/2fa/enable', { code: '000000' }, S.token)).status, 400);
    await ok('POST', '/auth/2fa/enable', { code: totp(st.secret) }, S.token, 200);
    assert.equal((await ok('GET', '/auth/2fa', undefined, S.token, 200)).enabled, true);

    const noCode = await loginRaw(S.email);
    assert.equal(noCode.status, 401);
    assert.equal(noCode.data.error, 'TOTP_REQUIRED');
    assert.equal((await loginRaw(S.email, '123456')).data.error, 'TOTP_INVALID');
    // yoqishda ishlatilgan kod qayta o'tmaydi; keyingi qadam kodi o'tadi
    assert.equal((await loginRaw(S.email, totp(st.secret))).status, 401, 'ishlatilgan kod qayta qabul qilindi');
    const good = await loginRaw(S.email, totp(st.secret, 1));
    assert.equal(good.status, 200);
    assert.ok(good.data.token);
    // ikkinchi marta setup — rad (yoqilgan)
    assert.equal((await req('POST', '/auth/2fa/setup', undefined, S.token)).status, 400);
    // o'chirish faqat to'g'ri kod bilan
    assert.equal((await req('POST', '/auth/2fa/disable', { code: '111111' }, S.token)).status, 400);
    // administrator tiklashi
    const A = await admin();
    assert.equal((await req('DELETE', `/settings/users/${S.id}/2fa`, undefined, S.token)).status, 403, 'sotuvchi 2FA ni tiklay oldi');
    await ok('DELETE', `/settings/users/${S.id}/2fa`, undefined, A, 200);
    assert.equal((await loginRaw(S.email)).status, 200);
  });
});
