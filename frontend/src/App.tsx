import { useEffect, useState } from 'react'

type Status = 'loading' | 'ok' | 'error'

const messages: Record<Status, string> = {
  loading: 'Checking the API…',
  ok: 'API and database are connected.',
  error: 'Could not reach the API or its database.',
}

function App() {
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/health', { signal: controller.signal })
      .then((res) => setStatus(res.ok ? 'ok' : 'error'))
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error')
      })
    return () => controller.abort()
  }, [])

  return (
    <main>
      <h1>Sa3ati</h1>
      <p role="status">{messages[status]}</p>
    </main>
  )
}

export default App
