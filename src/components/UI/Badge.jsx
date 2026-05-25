const colorMap = {
  green:  'bg-green-500/15 text-green-400 border border-green-500/30',
  yellow: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/30',
  red:    'bg-red-500/15 text-red-400 border border-red-500/30',
  gray:   'bg-gray-500/15 text-gray-400 border border-gray-500/30',
  blue:   'bg-blue-500/15 text-blue-400 border border-blue-500/30',
  cyan:   'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30',
}

export default function Badge({ color = 'gray', children, className = '' }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colorMap[color] ?? colorMap.gray} ${className}`}>
      {children}
    </span>
  )
}
