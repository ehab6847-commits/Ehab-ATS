import axios from 'axios'

// CRITICAL: Always use relative '/api' path.
// Vercel rewrites proxy /api/* to the backend server-side,
// keeping cookies on the same domain. Using an absolute URL
// (like https://ehab-ats.vercel.app/api) causes cross-origin
// requests which break HttpOnly cookies and SameSite=Lax policy.
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      window.dispatchEvent(new CustomEvent('unauthorized_session'))
    }
    return Promise.reject(error)
  }
)
