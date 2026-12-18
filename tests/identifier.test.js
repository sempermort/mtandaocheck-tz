import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTanzaniaNumber, identifyNumber, identifyMany } from '../src/identifier.js';
import config from '../data/prefixes.json' with { type: 'json' };

test('normalizes local, country-code and international formats', () => {
  for (const input of ['0712345678', '0712 345 678', '255712345678', '+255 712 345 678']) {
    assert.equal(normalizeTanzaniaNumber(input).normalized, '0712345678');
  }
});

test('rejects malformed and non-mobile numbers', () => {
  for (const input of ['', '0221234567', '071234567', '07123456789', '07ABC45678', '+254712345678']) {
    assert.equal(normalizeTanzaniaNumber(input).valid, false, input);
  }
});

test('maps every configured TCRA prefix to one operator', () => {
  const all = config.networks.flatMap(network => network.prefixes.map(prefix => ({ prefix, name: network.name })));
  assert.equal(all.length, 18);
  for (const item of all) {
    const result = identifyNumber(`${item.prefix}1234567`, config);
    assert.equal(result.valid, true, item.prefix);
    assert.equal(result.network.name, item.name);
  }
});

test('does not assign reserved, non-operational or unconfigured prefixes', () => {
  for (const prefix of ['060', '064', '080']) {
    assert.equal(identifyNumber(`${prefix}1234567`, config).valid, false, prefix);
  }
});

test('bulk lookup preserves input order and handles mixed validity', () => {
  const results = identifyMany(['0712345678', '0221234567', '+255 731 234 567'], config);
  assert.equal(results.length, 3);
  assert.equal(results[0].network.name, 'Yas');
  assert.equal(results[1].valid, false);
  assert.equal(results[2].network.name, 'TTCL');
});
