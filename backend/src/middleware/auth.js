import {findSession} from '../services/authService.js';
export async function requireAuth(req,res,next){try{const t=req.cookies?.sid;if(!t)return res.status(401).json({error:{code:'UNAUTHENTICATED',message:'Please sign in to continue.'}});const u=await findSession(t);if(!u)return res.status(401).json({error:{code:'SESSION_EXPIRED',message:'Your session has expired. Please sign in again.'}});req.user={id:u.id,name:u.name,email:u.email};next()}catch(e){next(e)}}

