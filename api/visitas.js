// Total recuperado de CountAPI (diegoasir_gonzalo_1_asir_contenido_hub) al migrar a Hits.
const historicalVisits = 452;
const counter = 'https://hits.sh/hub-asir.vercel.app.svg?style=flat-square&label=Visitas&color=238636';

module.exports = async function visitas(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  try {
    const response = await fetch(counter, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const match = (await response.text()).match(/<title>Visitas: (\d[\d,]*)<\/title>/);
    const value = match ? Number(match[1].replaceAll(',', '')) : NaN;
    if (!Number.isSafeInteger(value)) throw new Error('Total inválido');
    return res.status(200).json({ value: historicalVisits + value });
  } catch (error) {
    console.error('Contador del HUB', error.message);
    return res.status(502).end();
  }
};
