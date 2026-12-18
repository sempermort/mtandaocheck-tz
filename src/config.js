export async function loadPrefixConfig() {
  const response = await fetch('./data/prefixes.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Could not load prefix data (${response.status}).`);
  const config = await response.json();
  if (!Array.isArray(config.networks) || !config.source?.url) throw new Error('Prefix configuration is incomplete.');
  const seen = new Set();
  for (const network of config.networks) {
    for (const prefix of network.prefixes) {
      if (!/^0[67]\d$/.test(prefix) || seen.has(prefix)) throw new Error(`Invalid or duplicate prefix: ${prefix}`);
      seen.add(prefix);
    }
  }
  return config;
}
