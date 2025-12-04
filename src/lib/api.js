import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

let accessToken = null

const instance = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
})

instance.interceptors.request.use(config =>{
  if(accessToken){
    config.headers = config.headers || {}
    config.headers['Authorization'] = `Bearer ${accessToken}`
  }
  return config
})

instance.interceptors.response.use(
  r => r,
  async err =>{
    const original = err.config
    if(err.response && err.response.status === 401 && !original._retry){
      original._retry = true
      try{
        const res = await instance.post('/api/auth/refresh', {}, { withCredentials: true })
        accessToken = res.data.access_token || res.data.accessToken || res.data.access_token
        if(accessToken){
          original.headers['Authorization'] = `Bearer ${accessToken}`
          return instance(original)
        }
      }catch(e){
        // refresh failed
        return Promise.reject(err)
      }
    }
    return Promise.reject(err)
  }
)

const api = {
  setAccessToken: (t)=>{ accessToken = t },
  get: (url, opts)=>instance.get(url, opts),
  post: (url, data, opts)=>instance.post(url, data, opts),
  put: (url, data, opts)=>instance.put(url, data, opts),
  delete: (url, opts)=>instance.delete(url, opts),
}

export default api
