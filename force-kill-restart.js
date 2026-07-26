import { Client } from 'ssh2';

const SSH_CONFIG = {
  host: '154.84.59.36',
  port: 4544,
  username: 'root',
  password: 'wvbcNCDV1153'
};

function sshExec(conn, cmd, timeout = 15000) {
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

    // Step 1: Find PID
    let r = await sshExec(conn, 'lsof -ti :3001');
    const pids = r.output.trim().split('\n').filter(Boolean);
    console.log('PIDs on port 3001:', pids);

    // Step 2: Kill each PID
    for (const pid of pids) {
      console.log(`Killing PID ${pid}...`);
      await sshExec(conn, `kill -9 ${pid}`);
    }

    // Step 3: Wait and verify
    await new Promise(resolve => setTimeout(resolve, 2000));
    r = await sshExec(conn, 'lsof -ti :3001 || echo "PORT_FREE"');
    console.log('Port 3001:', r.output.trim());

    // Step 4: Start server
    console.log('Starting server...');
    await sshExec(conn, 'cd /var/www/learnhub/server && nohup node dist/index.js >> /var/www/learnhub/server.log 2>&1 &', 5000);
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Step 5: Verify
    r = await sshExec(conn, 'curl -s http://localhost:3001/api/health');
    console.log('Health:', r.output);

    r = await sshExec(conn, 'tail -5 /var/www/learnhub/server.log');
    console.log('Log:', r.output);

    // Step 6: Test forum endpoint
    r = await sshExec(conn, `curl -s http://localhost:3001/api/auth/login -X POST -H "Content-Type: application/json" -d '{"account":"admin","password":"123456"}'`);
    const loginData = JSON.parse(r.output);
    const token = loginData.data?.token;
    const userId = loginData.data?.user?.id;

    if (token) {
      r = await sshExec(conn, `curl -s http://localhost:3001/api/users/${userId}/forum-posts`);
      console.log('\nForum posts:', r.output);

      r = await sshExec(conn, `curl -s http://localhost:3001/api/users/${userId}/voice-notes`);
      console.log('Voice notes:', r.output.substring(0, 100));

      r = await sshExec(conn, `curl -s http://localhost:3001/api/users/${userId}/comments`);
      console.log('Comments:', r.output.substring(0, 100));

      // Test admin logs
      r = await sshExec(conn, `curl -s http://localhost:3001/api/admin/logs -H "Authorization: Bearer ${token}"`);
      console.log('Logs:', r.output.substring(0, 100));
    }

    conn.end();
    console.log('\nDone!');
  } catch (error) {
    console.error('Error:', error);
    conn.end();
  }
}

main();