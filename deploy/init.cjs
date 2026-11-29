const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const marker = '/home/node/.n8n/.veloura-restored';
if (fs.existsSync(marker)) process.exit(0);
const wf = JSON.parse(fs.readFileSync('/templates/veloura.storyspark.json','utf8'));
for (const n of wf.nodes) {
  if (n.name === 'SS Report Failure') n.parameters.url = 'http://web:8000/api/internal/n8n/executions/fail';
  if (typeof n.parameters.url === 'string') n.parameters.url = n.parameters.url.replace(/__(CF_ACCOUNT_[A-Za-z0-9]+)__/g, (_, key) => {
    if (!/^[a-f0-9]{32}$/.test(process.env[key] || '')) throw Error('Missing ' + key);
    return process.env[key];
  });
}
const credentials = JSON.parse(Buffer.from(process.env.VELOURA_ENCRYPTED_CREDENTIALS,'base64').toString());
if (!Array.isArray(credentials) || !credentials.length || credentials.some(c => typeof c.data !== 'string' || !c.data.startsWith('U2FsdGVk'))) throw Error('Expected encrypted credential records');
const dir=fs.mkdtempSync('/dev/shm/veloura-');
try {
  fs.writeFileSync(dir+'/credentials.json',JSON.stringify(credentials),{mode:0o600});
  fs.writeFileSync(dir+'/workflow.json',JSON.stringify([wf]),{mode:0o600});
  for (const cmd of [['import:credentials','--input='+dir+'/credentials.json'],['import:workflow','--input='+dir+'/workflow.json'],['publish:workflow','--id='+wf.id]]) execFileSync('n8n',cmd,{stdio:'inherit'});
  fs.writeFileSync(marker,'1');
} finally {fs.rmSync(dir,{recursive:true,force:true});}
