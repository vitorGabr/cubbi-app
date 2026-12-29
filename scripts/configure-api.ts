const origin = process.env.CUBBI_API_URL?.trim() ?? '';
if (origin) {
  const url = new URL(origin);
  if (
    url.origin !== origin.replace(/\/$/, '') ||
    !(
      url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
    )
  )
    throw new Error(
      'CUBBI_API_URL deve ser uma origem HTTPS sem caminho, credenciais ou parâmetros.',
    );
}
await Bun.write('.nitro/api.json', JSON.stringify({ origin }));
