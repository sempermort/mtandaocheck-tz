/** Tanzania mobile number normalization and original-prefix allocation lookup. */
export function normalizeTanzaniaNumber(input) {
  const original = String(input ?? '').trim();
  if (!original) return { valid: false, message: 'Enter a phone number.' };
  if (!/^[+\d\s().-]+$/.test(original)) {
    return { valid: false, message: 'Use digits only, with an optional +255 country code.' };
  }

  let digits = original.replace(/\D/g, '');
  if (original.startsWith('+')) {
    if (!digits.startsWith('255')) return { valid: false, message: 'International numbers must start with +255.' };
    digits = `0${digits.slice(3)}`;
  } else if (digits.startsWith('255')) {
    digits = `0${digits.slice(3)}`;
  }

  if (!/^0[67]\d{8}$/.test(digits)) {
    return { valid: false, message: 'Enter a valid 10-digit Tanzanian mobile number (06 or 07), or use the 255 country code.' };
  }
  return { valid: true, normalized: digits, international: `+255${digits.slice(1)}` };
}

export function identifyNumber(input, config) {
  const normalized = normalizeTanzaniaNumber(input);
  if (!normalized.valid) return { input: String(input ?? ''), ...normalized };

  const prefix = normalized.normalized.slice(0, 3);
  const network = config.networks.find(item => item.prefixes.includes(prefix));
  if (!network) {
    return { input: String(input ?? ''), ...normalized, prefix, valid: false,
      message: `Prefix ${prefix} is not listed as an operational mobile allocation in the configured TCRA reference.` };
  }
  return { input: String(input ?? ''), ...normalized, prefix, network, valid: true,
    classification: 'Original TCRA prefix allocation' };
}

export function identifyMany(inputs, config) {
  return inputs.map(input => identifyNumber(input, config));
}
