import { useEffect, useState } from 'react';

const API_URL = 'http://127.0.0.1:14605';

interface Overview {
  metrics: { stock_lines: number; shortage_alerts: number; active_dispatches: number; delivered: number };
  stocks: Array<{ id: number; item_name: string; warehouse: string; available_units: number; min_threshold: number; shortage: boolean }>;
  dispatches: Array<{ id: number; zone_name: string; priority: string; item_name: string; units_allocated: number; status: string; proof_of_delivery: string | null }>;
}

export default function App() {
  const [data, setData] = useState<Overview | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [zoneName, setZoneName] = useState('River Delta Shelter');
  const [priority, setPriority] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM'>('CRITICAL');
  const [itemName, setItemName] = useState('Potable Water Cases (12L)');
  const [units, setUnits] = useState(10);

  async function refresh() {
    setErrorMsg('');
    try {
      const res = await fetch(`${API_URL}/api/relief/overview`);
      if (!res.ok) throw new Error('Failed to load relief overview');
      setData(await res.json());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error');
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function allocate(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    const res = await fetch(`${API_URL}/api/relief/dispatch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ zone_name: zoneName, priority, item_name: itemName, units_allocated: Number(units) }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(body.detail) ? body.detail.map((d: any) => d.msg).join(', ') : String(body.detail ?? 'Allocation failed');
      setErrorMsg(msg);
      return;
    }
    setStatusMsg(`Dispatched ${units} units to ${zoneName}.`);
    await refresh();
  }

  async function deliver(id: number) {
    setErrorMsg('');
    setStatusMsg('');
    const res = await fetch(`${API_URL}/api/relief/dispatches/${id}/deliver`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proof_of_delivery: 'Confirmed by Field Lead' }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(body.detail) ? body.detail.map((d: any) => d.msg).join(', ') : String(body.detail ?? 'Delivery confirmation failed');
      setErrorMsg(msg);
      return;
    }
    setStatusMsg(`Dispatch #${id} marked DELIVERED.`);
    await refresh();
  }

  return (
    <main style={{ maxWidth: 1200, margin: '0 auto', padding: 24 }}>
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, color: '#f87171', fontSize: 28 }}>DisasterSupply</h1>
        <p style={{ margin: '4px 0 0', color: '#94a3b8' }}>Emergency Resource Allocation, Shortage Alerts &amp; Proof of Delivery</p>
      </header>

      {errorMsg && <div role="alert" style={{ padding: 12, background: '#450a0a', borderLeft: '4px solid #ef4444', borderRadius: 6, marginBottom: 16, color: '#fecaca' }}>{errorMsg}</div>}
      {statusMsg && <div role="status" style={{ padding: 12, background: '#1e293b', borderLeft: '4px solid #f87171', borderRadius: 6, marginBottom: 16 }}>{statusMsg}</div>}

      {data && (
        <>
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
            <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>Relief Stock Lines</div>
              <div style={{ fontSize: 26, fontWeight: 700 }}>{data.metrics.stock_lines}</div>
            </div>
            <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>Shortage Alerts</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#f87171' }}>{data.metrics.shortage_alerts}</div>
            </div>
            <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>Active Dispatches</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#fbbf24' }}>{data.metrics.active_dispatches}</div>
            </div>
            <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>Delivered</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#34d399' }}>{data.metrics.delivered}</div>
            </div>
          </section>

          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Active Relief Dispatches</h2>
              {data.dispatches.map((d) => (
                <div key={d.id} style={{ background: '#1e293b', padding: 12, borderRadius: 8, marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>[{d.priority}] {d.zone_name}</strong>
                    <span style={{ color: d.status === 'DELIVERED' ? '#34d399' : '#fbbf24', fontWeight: 700 }}>{d.status}</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#cbd5e1', margin: '4px 0' }}>
                    {d.units_allocated}x {d.item_name}
                  </div>
                  {d.proof_of_delivery && <div style={{ fontSize: 12, color: '#94a3b8' }}>POD: {d.proof_of_delivery}</div>}
                  {d.status === 'DISPATCHED' && (
                    <button onClick={() => deliver(d.id)} style={{ marginTop: 6, padding: '6px 12px', borderRadius: 6, border: 'none', background: '#10b981', color: '#052e16', fontWeight: 700, cursor: 'pointer' }}>
                      Confirm Proof of Delivery
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
                <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Priority Dispatch</h2>
                <form onSubmit={allocate} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <input aria-label="Affected Zone" value={zoneName} onChange={(e) => setZoneName(e.target.value)} placeholder="Affected Zone" required style={{ padding: 8, borderRadius: 6, background: '#1e293b', color: 'white', border: '1px solid #334155' }} />
                  <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as 'CRITICAL' | 'HIGH' | 'MEDIUM')} style={{ padding: 8, borderRadius: 6, background: '#1e293b', color: 'white', border: '1px solid #334155' }}>
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                  </select>
                  <select aria-label="Relief Item" value={itemName} onChange={(e) => setItemName(e.target.value)} style={{ padding: 8, borderRadius: 6, background: '#1e293b', color: 'white', border: '1px solid #334155' }}>
                    {data.stocks.map((s) => (
                      <option key={s.id} value={s.item_name}>{s.item_name} ({s.available_units} avail)</option>
                    ))}
                  </select>
                  <input aria-label="Units" type="number" min={1} value={units} onChange={(e) => setUnits(Number(e.target.value))} style={{ padding: 8, borderRadius: 6, background: '#1e293b', color: 'white', border: '1px solid #334155' }} />
                  <button type="submit" style={{ padding: 10, borderRadius: 8, border: 'none', background: '#f87171', color: '#0f172a', fontWeight: 700, cursor: 'pointer' }}>
                    Allocate &amp; Dispatch
                  </button>
                </form>
              </div>

              <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
                <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Depot Stock Levels</h2>
                {data.stocks.map((s) => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #1e293b', fontSize: 13 }}>
                    <span>{s.item_name}</span>
                    <strong style={{ color: s.shortage ? '#f87171' : '#34d399' }}>{s.available_units} / {s.min_threshold} min</strong>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
