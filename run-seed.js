import { Client } from 'ssh2';

const SSH_CONFIG = {
  host: '154.84.59.36',
  port: 4544,
  username: 'root',
  password: 'wvbcNCDV1153'
};

function sshExec(conn, cmd, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve({ code: -1, output: 'TIMEOUT' }), timeout);
    conn.exec(cmd, (err, stream) => {
      if (err) { clearTimeout(timer); return reject(err); }
      let output = '';
      stream.on('data', (data) => { output += data.toString(); });
      stream.stderr.on('data', (data) => { output += data.toString(); });
      stream.on('close', (code) => { clearTimeout(timer); resolve({ code, output }); });
    });
  });
}

async function main() {
  const conn = new Client();

  try {
    await new Promise((resolve, reject) => {
      conn.on('ready', resolve).on('error', reject).connect(SSH_CONFIG);
    });
    console.log('SSH connected');

    // Run seed script
    console.log('Running seed...');
    let r = await sshExec(conn, 'cd /var/www/learnhub/server && node dist/seed.js 2>&1', 60000);
    console.log(r.output);

    // Check note count
    r = await sshExec(conn, 'curl -s http://localhost:3001/api/notes?limit=1 | node -e "process.stdin.on(\'data\',d=>{const j=JSON.parse(d);console.log(\'Total notes:\',j.data.pagination.total)})"');
    console.log(r.output);

    // Test specific category
    r = await sshExec(conn, `curl -s "http://localhost:3001/api/notes?category=${encodeURIComponent('高等数学')}&limit=5"`);
    const data = JSON.parse(r.output);
    console.log('高等数学 notes:', data.data?.notes?.length || 0);

    r = await sshExec(conn, `curl -s "http://localhost:3001/api/notes?category=${encodeURIComponent('线性代数')}&limit=5"`);
    const data2 = JSON.parse(r.output);
    console.log('线性代数 notes:', data2.data?.notes?.length || 0);

    r = await sshExec(conn, `curl -s "http://localhost:3001/api/notes?category=${encodeURIComponent('编程')}&limit=5"`);
    const data3 = JSON.parse(r.output);
    console.log('编程 notes:', data3.data?.notes?.length || 0);

    conn.end();
    console.log('Done!');
  } catch (error) {
    console.error('Error:', error);
    conn.end();
  }
}

main();