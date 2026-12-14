export function notFound(req,res){res.status(404).json({error:{code:'NOT_FOUND',message:'Route not found.'}})}
export function errorHandler(err,req,res,next){if(res.headersSent)return next(err);console.error(err.message);const status=err.status||500;res.status(status).json({error:{code:err.code||'INTERNAL_ERROR',message:status<500?err.message:'An unexpected server error occurred.'}})}

