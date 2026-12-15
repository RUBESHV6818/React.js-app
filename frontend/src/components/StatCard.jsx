export default function StatCard({ label, value, note, icon: Icon, tone = 'blue' }) {
  return <article className="stat-card"><div className="stat-card-top"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon size={17} strokeWidth={1.8} /></span></div><strong>{value}</strong>{note && <small>{note}</small>}</article>;
}
