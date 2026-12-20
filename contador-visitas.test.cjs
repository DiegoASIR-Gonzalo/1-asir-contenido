const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
assert.match(html, /id="visitas"[\s\S]*?src="https:\/\/hits\.sh\/hub-asir\.vercel\.app\.svg/);
assert.match(html, /contador no disponible/);
assert.doesNotMatch(html, /countapi\.mileshilliard\.com/);
assert.match(html, /class="friend-blog-link" href="https:\/\/alejandro-portafolio\.web\.app\//);
