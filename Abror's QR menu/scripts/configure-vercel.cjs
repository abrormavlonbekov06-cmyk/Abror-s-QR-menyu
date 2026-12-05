const {spawnSync}=require('child_process');
const crypto=require('crypto');
require('dotenv').config({path:'backend/.env'});
(async()=>{
 const values={JWT_SECRET:crypto.randomBytes(48).toString('hex'),JWT_REFRESH_SECRET:crypto.randomBytes(48).toString('hex'),SUPERADMIN_EMAIL:process.env.SUPERADMIN_EMAIL,SUPERADMIN_PASSWORD_HASH:await require('bcryptjs').hash(process.env.SUPERADMIN_PASSWORD,12),TRUST_PROXY:'1',NODE_ENV:'production'};
 for(const [key,value] of Object.entries(values)){
  const result=spawnSync('cmd.exe',['/d','/s','/c','npx --yes vercel@latest env add '+key+' production'],{input:value,encoding:'utf8',windowsHide:true});
  if(result.status!==0){console.error('Failed to configure '+key);process.exit(1);}console.log(key+' configured');
 }
})();
