export default function AppLoading() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading workspace">
      <div className="stack">
        <span className="skeleton" style={{ width: 220, height: 18 }} />
        <span className="skeleton" style={{ width: 360, height: 30 }} />
      </div>
      <div className="stat-grid">
        {[0, 1, 2, 3].map((index) => <div className="card" key={index}><span className="skeleton" style={{ width: "60%", height: 12 }} /><span className="skeleton" style={{ width: "40%", height: 26, marginTop: 12 }} /></div>)}
      </div>
      <div className="card"><span className="skeleton" style={{ width: "100%", height: 160 }} /></div>
    </div>
  );
}
