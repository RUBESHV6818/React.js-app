import crypto from 'node:crypto';import {pool} from '../config/db.js';
const hash=v=>crypto.createHash('sha256').update(v).digest('hex');
export async function createSession(userId,hours=12){const token=crypto.randomBytes(32).toString('base64url');await pool.execute('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL ? HOUR))',[userId,hash(token),hours]);return token}
export async function findSession(token){const [r]=await pool.execute('SELECT u.id,u.name,u.email,u.employee_id,u.role,u.office_id,u.is_active,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP()',[hash(token)]);return r[0]||null}
export async function deleteSession(token){await pool.execute('DELETE FROM sessions WHERE token_hash=?',[hash(token)])}
export async function login(email){const [r]=await pool.execute('SELECT id,name,email,password,role,office_id,is_active FROM users WHERE email=? LIMIT 1',[email.toLowerCase()]);return r[0]||null}
