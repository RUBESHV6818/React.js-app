import {Navigate,useLocation} from 'react-router-dom';import{useAuth}from'../context/AuthContext';export function ProtectedRoute({children}){const{user,loading}=useAuth(),loc=useLocation();if(loading)return <div className='page-loading'>Loading your workspace…</div>;return user?children:<Navigate to='/login' replace state={{from:loc.pathname}}/>}

