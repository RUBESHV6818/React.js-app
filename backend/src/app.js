import 'dotenv/config';
import express from 'express';import cors from 'cors';import helmet from 'helmet';import cookieParser from 'cookie-parser';import path from 'node:path';import authRoutes from './routes/authRoutes.js';import employeeRoutes from './routes/employeeRoutes.js';import officeRoutes from './routes/officeRoutes.js';import attendanceRoutes from './routes/attendanceRoutes.js';import adminAttendanceRoutes from './routes/adminAttendanceRoutes.js';import reportRoutes from './routes/reportRoutes.js';import {requireAuth} from './middleware/auth.js';import {requireRole} from './middleware/roles.js';import {notFound,errorHandler} from './middleware/errors.js';import {requireCsrf} from './middleware/csrf.js';
export const app=express();
const allowed=(process.env.FRONTEND_ORIGIN||'http://localhost:5173').split(',').map(s=>s.trim());
app.disable('x-powered-by');app.set('trust proxy','loopback');app.use(helmet());app.use(cors({origin(origin,cb){if(!origin||allowed.includes(origin))return cb(null,true);return cb(new Error('Origin not allowed'))},credentials:true}));app.use(express.json({limit:'20kb'}));app.use(cookieParser());app.use(requireCsrf);
app.get('/api/health',(req,res)=>res.json({data:{status:'ok'}}));app.use('/api/auth',authRoutes);
app.use('/api/employees',requireAuth,requireRole('admin'),employeeRoutes);
app.use('/api/offices',requireAuth,officeRoutes);
app.use('/api/attendance',requireAuth,requireRole('employee'),attendanceRoutes);
app.use('/api/admin/attendance',requireAuth,requireRole('admin'),adminAttendanceRoutes);
app.use('/api/reports',requireAuth,requireRole('admin'),reportRoutes);
if(process.env.NODE_ENV==='production'){const dist=path.resolve(process.cwd(),'../frontend/dist');app.use(express.static(dist));app.get('*',(req,res,next)=>req.path.startsWith('/api/')?next():res.sendFile(path.join(dist,'index.html')))}
app.use(notFound);app.use(errorHandler);
