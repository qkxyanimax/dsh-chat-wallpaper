const fs = require('fs');
const vm = require('vm');

for (const f of process.argv.slice(2)) {
  const code = fs.readFileSync(f, 'utf8');
  try {
    new vm.Script('"use strict";\n' + code, { filename: f });
    console.log(f, 'strict OK');
  } catch (e) {
    console.log(f, 'STRICT FAIL:', e.message);
  }
}
