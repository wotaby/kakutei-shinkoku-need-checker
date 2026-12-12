const fs = require('fs'), path = require('path');
const { calc } = require(path.join(__dirname, '..', 'calc.js'));
const cases = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, 'cases.json'), 'utf8'));
console.log(JSON.stringify(cases.map(c => calc(c.input))));
