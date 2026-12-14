import {Router} from 'express';import {requireAuth} from '../middleware/auth.js';import * as c from '../controllers/recordController.js';
const r=Router();r.use(requireAuth);r.get('/',c.list);r.get('/summary',c.summary);r.get('/:id',c.get);r.post('/',c.create);r.put('/:id',c.update);r.delete('/:id',c.remove);export default r;

