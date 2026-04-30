const fs = require('fs');

const walk = (d) => fs.readdirSync(d).flatMap(f => fs.statSync(d+'/'+f).isDirectory() ? walk(d+'/'+f) : d+'/'+f);

const files = walk('e:/birds/client/src').filter(f => f.endsWith('.js') || f.endsWith('.jsx'));

files.forEach(f => {
  const orig = fs.readFileSync(f, 'utf8');
  let fixed = orig.split('\\${').join('${').split('\\`').join('`');
  if (orig !== fixed) {
    fs.writeFileSync(f, fixed);
    console.log('Fixed ' + f);
  }
});

const serverIndex = 'e:/birds/server/index.js';
if (fs.existsSync(serverIndex)) {
  const orig = fs.readFileSync(serverIndex, 'utf8');
  let fixed = orig.split('\\${').join('${').split('\\`').join('`');
  if (orig !== fixed) {
    fs.writeFileSync(serverIndex, fixed);
    console.log('Fixed ' + serverIndex);
  }
}

console.log('Sweep complete');
