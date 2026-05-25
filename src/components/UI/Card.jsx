export default function Card({ children, className = '' }) {
  return (
    <div className={`bg-gray-800 border border-gray-700 rounded-xl p-5 ${className}`}>
      {children}
    </div>
  )
}

export function StatCard({ label, value, sub, icon: Icon, color = 'cyan' }) {
  const colors = {
    cyan:   'text-cyan-400 bg-cyan-500/10',
    green:  'text-green-400 bg-green-500/10',
    yellow: 'text-yellow-400 bg-yellow-500/10',
    red:    'text-red-400 bg-red-500/10',
    blue:   'text-blue-400 bg-blue-500/10',
  }
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 flex items-center gap-4">
      {Icon && (
        <div className={`p-3 rounded-xl ${colors[color]}`}>
          <Icon className={`w-6 h-6 ${colors[color].split(' ')[0]}`} />
        </div>
      )}
      <div>
        <p className="text-sm text-gray-400">{label}</p>
        <p className="text-2xl font-bold text-gray-100 leading-tight">{value}</p>
        {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}
