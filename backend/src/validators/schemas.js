import {z} from 'zod';
export const recordSchema=z.object({name:z.string().trim().min(1).max(160),description:z.string().trim().max(5000).default(''),category:z.string().trim().min(1).max(80),status:z.enum(['Active','Inactive'])}).strict();
export const credentialsSchema=z.object({email:z.string().trim().email().max(254),password:z.string().min(1).max(200)}).strict();

