// 毎日電車 : passages ligne N en temps réel (PRIM / IDFM) à Saint-Cyr et Paris Montparnasse.
// La clé PRIM reste côté serveur (secret PRIM_API_KEY). Cache 45 s pour ménager le quota (1 000 req/jour).
const KEY = Deno.env.get('PRIM_API_KEY') || '';
const H = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30' };
const STOPS = { sc: 'STIF:StopArea:SP:73731:', pm: 'STIF:StopArea:SP:71139:' };
const LINE_N = 'C01736';
let cache: { at: number; body: string } | null = null;
const v = (x: any) => Array.isArray(x) ? x[0]?.value : x?.value;
async function stop(ref: string) {
  const r = await fetch('https://prim.iledefrance-mobilites.fr/marketplace/stop-monitoring?MonitoringRef=' + encodeURIComponent(ref), { headers: { apiKey: KEY, Accept: 'application/json' } });
  if (!r.ok) throw new Error('PRIM ' + r.status);
  const j = await r.json();
  const visits = j?.Siri?.ServiceDelivery?.StopMonitoringDelivery?.[0]?.MonitoredStopVisit || [];
  return visits.filter((s: any) => (v(s.MonitoredVehicleJourney?.LineRef) || '').includes(LINE_N)).map((s: any) => {
    const j = s.MonitoredVehicleJourney, c = j.MonitoredCall || {};
    const pf = v(c.DeparturePlatformName) || v(c.ArrivalPlatformName) || '';
    return {
      m: v(j.JourneyNote) || '',
      n: (j.TrainNumbers?.TrainNumberRef || []).map((x: any) => x.value).concat(v(j.VehicleJourneyName) ? [v(j.VehicleJourneyName)] : []),
      dest: v(j.DestinationName) || '',
      ad: c.AimedDepartureTime || null, ed: c.ExpectedDepartureTime || null, ds: c.DepartureStatus || '',
      aa: c.AimedArrivalTime || null, ea: c.ExpectedArrivalTime || null, as: c.ArrivalStatus || '',
      pf: pf === 'unknown' ? '' : pf,
    };
  });
}
Deno.serve(async () => {
  if (!KEY) return new Response(JSON.stringify({ error: 'no key' }), { status: 500, headers: H });
  if (cache && Date.now() - cache.at < 45000) return new Response(cache.body, { headers: H });
  try {
    const [sc, pm] = await Promise.all([stop(STOPS.sc), stop(STOPS.pm)]);
    const body = JSON.stringify({ at: new Date().toISOString(), sc, pm });
    cache = { at: Date.now(), body };
    return new Response(body, { headers: H });
  } catch (e) {
    if (cache) return new Response(cache.body, { headers: H });
    return new Response(JSON.stringify({ error: String(e) }), { status: 502, headers: H });
  }
});

