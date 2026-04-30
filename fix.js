const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory() && !file.includes('node_modules')) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.js') || file.endsWith('.jsx')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk('e:/birds');
files.forEach(f => {
  if (f.includes('fix.js')) return;
  let content = fs.readFileSync(f, 'utf8');
  let newContent = content.replace(/\\\`/g, '`').replace(/\\\$\\{/g, '${');
  if (content !== newContent) {
    fs.writeFileSync(f, newContent);
    console.log('Fixed ' + f);
  }
});
console.log('Done');
