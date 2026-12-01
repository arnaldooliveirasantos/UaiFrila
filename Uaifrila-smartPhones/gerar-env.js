const fs=require('fs');
const env=fs.readFileSync('.env','utf8');
const m=env.match(/^API_URL=(.*)$/m);
if(!m){ console.error('API_URL nao achado no .env'); process.exit(1); }
const url=m[1].trim().replace(/^["']|["']$/g,'');
const out=`// Gerado de .env por gerar-env.js - nao edite na mao, edite o .env e rode gerar-env.bat\nexport const API_URL = '${url}';\n`;
fs.writeFileSync('src/config/env.ts', out);
console.log('OK: src/config/env.ts gerado com API_URL='+url);
