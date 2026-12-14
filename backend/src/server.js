import 'dotenv/config';import {app} from './app.js';import {pool} from './config/db.js';
const port=Number(process.env.PORT||4000);const server=app.listen(port,()=>console.log(`API listening on ${port}`));
async function shutdown(){server.close(async()=>{await pool.end();process.exit(0)})}process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);

