import { Client } from 'ssh2';

const SSH_CONFIG = {
  host: '154.84.59.36',
  port: 4544,
  username: 'root',
  password: 'wvbcNCDV1153'
};

function sshExec(conn, cmd) {
  return new Promise((resolve, reject) => {
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      let output = '';
      stream.on('data', (data) => { output += data.toString(); });
      stream.stderr.on('data', (data) => { output += data.toString(); });
      stream.on('close', (code) => {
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

    // Find and kill ALL node processes on port 3001
    console.log('\n=== Finding processes on port 3001 ===');
    let r = await sshExec(conn, 'lsof -i :3001 2>/dev/null || ss -tlnp | grep 3001');
    console.log(r.output);

    // Kill by port
    console.log('=== Killing processes ===');
    r = await sshExec(conn, 'fuser -k 3001/tcp 2>/dev/null || true');
    console.log(r.output || 'fuser done');

    await new Promise(resolve => setTimeout(resolve, 2000));

    // Try again
    r = await sshExec(conn, 'pkill -9 -f "node dist/index.js" 2>/dev/null || true');
    await new Promise(resolve => setTimeout(resolve, 1000));

    r = await sshExec(conn, 'ss -tlnp | grep 3001 || echo "Port 3001 is now free"');
    console.log('Port status:', r.output.trim());

    // Start fresh
    console.log('\n=== Starting server ===');
    r = await sshExec(conn, 'cd /var/www/learnhub/server && nohup node dist/index.js > /var/www/learnhub/server.log 2>&1 &');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Verify
    r = await sshExec(conn, 'ps aux | grep "node dist/index.js" | grep -v grep');
    console.log('Process:', r.output.trim() ? 'Running' : 'NOT RUNNING');

    r = await sshExec(conn, 'curl -s http://localhost:3001/api/health');
    console.log('Health:', r.output);

    // Test new endpoints
    r = await sshExec(conn, `curl -s http://localhost:3001/api/auth/login -X POST -H "Content-Type: application/json" -d '{"account":"admin","password":"123456"}'`);
    const loginData = JSON.parse(r.output);
    const token = loginData.data?.token;
    const userId = loginData.data?.user?.id;

    if (token) {
      console.log('\n=== Testing new endpoints ===');
      
      r = await sshExec(conn, `curl -s http://localhost:3001/api/users/${userId}/voice-notes`);
      console.log('Voice notes:', r.output.substring(0, 100));

      r = await sshExec(conn, `curl -s http://localhost:3001/api/users/${userId}/forum-posts`);
      console.log('Forum posts:', r.output.substring(0, 100));

      r = await sshExec(conn, `curl -s http://localhost:3001/api/admin/logs -H "Authorization: Bearer ${token}"`);
      console.log('Admin logs:', r.output.substring(0, 100));

      r = await sshExec(conn, `curl -s http://localhost:3001/api/admin/logs/stats -H "Authorization: Bearer ${token}"`);
      console.log('Log stats:', r.output.substring(0, 100));
    }

    conn.end();
    console.log('\nDone!');
  } catch (error) {
    console.error('Error:', error);
    conn.end();
  }
}

main();