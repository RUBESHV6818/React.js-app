import 'dotenv/config';
import express from 'express';import cors from 'cors';import helmet from 'helmet';import cookieParser from 'cookie-parser';import path from 'node:path';import {fileURLToPath} from 'node:url';import authRoutes from './routes/authRoutes.js';import recordRoutes from './routes/recordRoutes.js';import {notFound,errorHandler} from './middleware/errors.js';import {requireCsrf} from './middleware/csrf.js';
export const app=express();
const allowed=(process.env.FRONTEND_ORIGIN||'http://localhost:5173').split(',').map(s=>s.trim());
app.disable('x-powered-by');app.use(helmet());app.use(cors({origin(origin,cb){if(!origin||allowed.includes(origin))return cb(null,true);return cb(new Error('Origin not allowed'))},credentials:true}));app.use(express.json({limit:'20kb'}));app.use(cookieParser());app.use(requireCsrf);
app.get('/api/health',(req,res)=>res.json({data:{status:'ok'}}));app.use('/api/auth',authRoutes);app.use('/api/records',recordRoutes);
if(process.env.NODE_ENV==='production'){const dist=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../frontend/dist');app.use(express.static(dist));app.get('*',(req,res,next)=>req.path.startsWith('/api/')?next():res.sendFile(path.join(dist,'index.html')))}
app.use(notFound);app.use(errorHandler);

