import 'dotenv/config';import bcrypt from 'bcryptjs';import {pool} from '../src/config/db.js';
const {ADMIN_NAME,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
if(!ADMIN_NAME||!ADMIN_EMAIL||!ADMIN_PASSWORD||ADMIN_PASSWORD.length<12)throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in environment.');
try{const [existing]=await pool.execute('SELECT id FROM users WHERE email=?',[ADMIN_EMAIL.toLowerCase()]);if(existing.length){console.log('Admin already exists; no changes made.')}else{await pool.execute('INSERT INTO users(name,email,password) VALUES(?,?,?)',[ADMIN_NAME,ADMIN_EMAIL.toLowerCase(),await bcrypt.hash(ADMIN_PASSWORD,12)]);console.log('Admin created. Remove ADMIN_PASSWORD from the environment now.')}}finally{await pool.end()}

