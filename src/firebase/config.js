import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
}

const missingVars = Object.entries(firebaseConfig)
  .filter(([, v]) => !v)
  .map(([k]) => k)

if (missingVars.length > 0) {
  document.getElementById('root').innerHTML = `
    <div style="min-height:100vh;background:#111827;display:flex;align-items:center;justify-content:center;font-family:sans-serif;padding:2rem">
      <div style="background:#1F2937;border:1px solid #374151;border-radius:1rem;padding:2rem;max-width:480px;width:100%">
        <h2 style="color:#F87171;margin:0 0 1rem">Configuração incompleta</h2>
        <p style="color:#9CA3AF;margin:0 0 1rem;font-size:.9rem">
          As seguintes variáveis de ambiente do Firebase estão ausentes:
        </p>
        <ul style="color:#FCA5A5;font-size:.85rem;margin:0 0 1rem;padding-left:1.5rem">
          ${missingVars.map(v => `<li style="margin:.25rem 0">${v}</li>`).join('')}
        </ul>
        <p style="color:#6B7280;font-size:.8rem;margin:0">
          Adicione-as em <strong style="color:#9CA3AF">Vercel → Settings → Environment Variables</strong> e faça redeploy.
        </p>
      </div>
    </div>
  `
  throw new Error(`Firebase: variáveis ausentes: ${missingVars.join(', ')}`)
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db   = getFirestore(app)
export const googleProvider = new GoogleAuthProvider()
