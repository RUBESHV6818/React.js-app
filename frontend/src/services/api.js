import axios from 'axios';
export const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'/api',withCredentials:true,headers:{'Content-Type':'application/json'}});
let csrfToken='';
api.interceptors.request.use(async config=>{if(['post','put','patch','delete'].includes(config.method?.toLowerCase())){if(!csrfToken){const r=await api.get('/auth/csrf');csrfToken=r.data.data.csrfToken}config.headers['X-CSRF-Token']=csrfToken}return config});


