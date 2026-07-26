import { Client } from 'ssh2';

const SSH_CONFIG = {
  host: '154.84.59.36',
  port: 4544,
  username: 'root',
  password: 'wvbcNCDV1153'
};

function sshExec(conn, cmd, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      resolve({ code: -1, output: 'TIMEOUT' });
    }, timeout);
    
    conn.exec(cmd, (err, stream) => {
      if (err) { clearTimeout(timer); return reject(err); }
      let output = '';
      stream.on('data', (data) => { output += data.toString(); });
      stream.stderr.on('data', (data) => { output += data.toString(); });
      stream.on('close', (code) => {
        clearTimeout(timer);
        resolve({ code, output });
      });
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

    // Kill old process
    console.log('Killing old process...');
    await sshExec(conn, 'fuser -k 3001/tcp 2>/dev/null; pkill -9 -f "node dist/index.js" 2>/dev/null; sleep 2');
    
    let r = await sshExec(conn, 'ss -tlnp | grep 3001 || echo "FREE"');
    console.log('Port 3001:', r.output.trim());

    // Start server using a script file
    console.log('Starting server...');
    await sshExec(conn, 'cd /var/www/learnhub/server && bash -c "nohup node dist/index.js > /var/www/learnhub/server.log 2>&1 &" && sleep 3 && echo "STARTED"');

    // Check
    r = await sshExec(conn, 'ps aux | grep "node dist/index.js" | grep -v grep | head -1');
    console.log('Process:', r.output.trim() ? 'Running' : 'NOT RUNNING');

    r = await sshExec(conn, 'curl -s http://localhost:3001/api/health');
    console.log('Health:', r.output);

    // Test new endpoints
    r = await sshExec(conn, `curl -s http://localhost:3001/api/auth/login -X POST -H "Content-Type: application/json" -d '{"account":"admin","password":"123456"}'`);
    const loginData = JSON.parse(r.output);
    const token = loginData.data?.token;
    const userId = loginData.data?.user?.id;

    if (token) {
      r = await sshExec(conn, `curl -s http://localhost:3001/api/users/${userId}/voice-notes`);
      console.log('Voice:', r.output.substring(0, 80));

      r = await sshExec(conn, `curl -s http://localhost:3001/api/users/${userId}/forum-posts`);
      console.log('Forum:', r.output.substring(0, 80));

      r = await sshExec(conn, `curl -s http://localhost:3001/api/admin/logs -H "Authorization: Bearer ${token}"`);
      console.log('Logs:', r.output.substring(0, 80));

      r = await sshExec(conn, `curl -s http://localhost:3001/api/admin/logs/stats -H "Authorization: Bearer ${token}"`);
      console.log('Stats:', r.output.substring(0, 80));
    }

    conn.end();
    console.log('Done!');
  } catch (error) {
    console.error('Error:', error);
    conn.end();
  }
}

main();