import bcrypt from 'bcryptjs';
import {createSession,deleteSession,login} from '../services/authService.js';
import {credentialsSchema} from '../validators/schemas.js';
import {pool} from '../config/db.js';
const cookieOptions=()=>({httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:Number(process.env.SESSION_TTL_HOURS||12)*3600000});
export async function signIn(req,res,next){try{const parsed=credentialsSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:{code:'VALIDATION_ERROR',message:'Enter a valid email and password.'}});const user=await login(parsed.data.email,parsed.data.password);if(!user||!await bcrypt.compare(parsed.data.password,user.password)||!user.is_active)return res.status(401).json({error:{code:'INVALID_CREDENTIALS',message:'Email or password is incorrect, or this account is inactive.'}});const sid=await createSession(user.id,Number(process.env.SESSION_TTL_HOURS||12));res.cookie('sid',sid,cookieOptions());res.json({data:{user:{id:user.id,name:user.name,email:user.email,employeeId:user.employee_id,role:user.role,officeId:user.office_id}}})}catch(e){next(e)}}
export async function signOut(req,res,next){try{if(req.cookies?.sid)await deleteSession(req.cookies.sid);res.clearCookie('sid',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/'});res.clearCookie('csrf',{httpOnly:false,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/'});res.json({data:{message:'Signed out.'}})}catch(e){next(e)}}
export function currentUser(req,res){res.json({data:{user:req.user}})}



