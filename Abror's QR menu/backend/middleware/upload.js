const multer=require('multer');
const allowed=new Set(['image/jpeg','image/png','image/webp']);
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:2*1024*1024,files:2},fileFilter:(req,file,cb)=>cb(allowed.has(file.mimetype)?null:new Error('JPG, PNG yoki WebP rasm tanlang'),allowed.has(file.mimetype))});
upload.url=file=>file?'data:'+file.mimetype+';base64,'+file.buffer.toString('base64'):'';
module.exports=upload;
