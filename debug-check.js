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

    // 登录并查看完整响应
    let r = await sshExec(conn, `curl -s http://localhost:3001/api/auth/login -X POST -H "Content-Type: application/json" -d '{"account":"admin","password":"123456"}'`);
    console.log('Login response:', r.output);

    const loginData = JSON.parse(r.output);
    const token = loginData.token;
    console.log('Token:', token ? token.substring(0, 50) + '...' : 'MISSING');

    if (token) {
      // 测试 Dashboard
      r = await sshExec(conn, `curl -s http://localhost:3001/api/admin/dashboard -H "Authorization: Bearer ${token}"`);
      console.log('\nDashboard:', r.output);
    }

    // 检查 nginx 配置
    r = await sshExec(conn, 'cat /etc/nginx/conf.d/costar.us.ci.conf 2>/dev/null || cat /etc/nginx/sites-enabled/costar.us.ci.conf 2>/dev/null || echo "Config not found"');
    console.log('\nNginx config:');
    console.log(r.output);

    // 检查 nginx 状态
    r = await sshExec(conn, 'systemctl status nginx 2>&1 | head -5');
    console.log('\nNginx status:', r.output);

    // 检查 8088 端口
    r = await sshExec(conn, 'netstat -tlnp | grep 8088');
    console.log('\nPort 8088:', r.output || 'Not listening');

    conn.end();
  } catch (error) {
    console.error('Error:', error);
    conn.end();
  }
}

main();