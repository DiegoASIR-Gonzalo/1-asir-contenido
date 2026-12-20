// Mantiene el contador del HUB y entrega solo el total, sin insertar SVG externo.
const counter = 'https://hits.sh/hub-asir.vercel.app.svg?style=flat-square&label=Visitas&color=238636';

module.exports = async function visitas(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  try {
    if (req.query.historico === '1') {
      const old = await fetch('https://countapi.mileshilliard.com/api/v1/get/diegoasir_gonzalo_1_asir_contenido_hub', { signal: AbortSignal.timeout(7000) });
      if (!old.ok) return res.status(old.status).end();
      const { value } = await old.json();
      if (!/^\d+$/.test(String(value))) throw new Error('Histórico inválido');
      res.setHeader('Cache-Control', 'public, s-maxage=86400');
      return res.status(200).json({ value: Number(value) });
    }
    const response = await fetch(counter, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const match = (await response.text()).match(/<title>Visitas: (\d[\d,]*)<\/title>/);
    const value = match ? Number(match[1].replaceAll(',', '')) : NaN;
    if (!Number.isSafeInteger(value)) throw new Error('Total inválido');
    return res.status(200).json({ value });
  } catch (error) {
    console.error('Contador del HUB', error.message);
    return res.status(502).end();
  }
};
