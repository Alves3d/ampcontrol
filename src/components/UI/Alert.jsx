const styles = {
  warning: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300',
  error:   'bg-red-500/10 border-red-500/30 text-red-300',
  info:    'bg-blue-500/10 border-blue-500/30 text-blue-300',
  success: 'bg-green-500/10 border-green-500/30 text-green-300',
}

export default function Alert({ type = 'info', children, className = '' }) {
  return (
    <div className={`border rounded-lg px-4 py-3 text-sm ${styles[type]} ${className}`}>
      {children}
    </div>
  )
}
