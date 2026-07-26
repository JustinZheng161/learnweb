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

    // 1. 查看服务器日志
    console.log('=== 服务器日志 (最后50行) ===');
    let r = await sshExec(conn, 'tail -50 /var/www/learnhub/server.log 2>/dev/null');
    console.log(r.output);

    // 2. 测试各 API 端点
    console.log('\n=== 测试 API 端点 ===');
    r = await sshExec(conn, 'curl -s http://localhost:3001/api/health');
    console.log('Health:', r.output);

    r = await sshExec(conn, 'curl -s http://localhost:3001/api/notes?limit=2');
    console.log('Notes:', r.output.substring(0, 200));

    r = await sshExec(conn, 'curl -s http://localhost:3001/api/forum?limit=2');
    console.log('Forum:', r.output.substring(0, 200));

    // 3. 登录获取 token
    r = await sshExec(conn, `curl -s http://localhost:3001/api/auth/login -X POST -H "Content-Type: application/json" -d '{"account":"admin","password":"123456"}'`);
    const loginData = JSON.parse(r.output);
    const token = loginData.data?.token;
    console.log('\nLogin:', loginData.success ? 'OK' : 'Failed');

    if (token) {
      // 4. 测试用户统计
      const userId = loginData.data.user.id;
      console.log('\n=== 用户统计测试 ===');
      r = await sshExec(conn, `curl -s http://localhost:3001/api/users/${userId}/stats`);
      console.log('Stats:', r.output);

      r = await sshExec(conn, `curl -s http://localhost:3001/api/users/${userId}`);
      console.log('User info:', r.output.substring(0, 300));

      // 5. 测试评论
      console.log('\n=== 评论测试 ===');
      r = await sshExec(conn, 'curl -s http://localhost:3001/api/notes?limit=1');
      const notesData = JSON.parse(r.output);
      if (notesData.data?.notes?.length > 0) {
        const noteId = notesData.data.notes[0].id;
        r = await sshExec(conn, `curl -s http://localhost:3001/api/comments/note/${noteId}`);
        console.log('Comments:', r.output.substring(0, 300));

        // 测试发表评论
        r = await sshExec(conn, `curl -s http://localhost:3001/api/comments -X POST -H "Content-Type: application/json" -H "Authorization: Bearer ${token}" -d '{"note_id":"${noteId}","content":"测试评论"}'`);
        console.log('Post comment:', r.output);
      }

      // 6. 测试管理员仪表盘
      console.log('\n=== 管理员仪表盘 ===');
      r = await sshExec(conn, `curl -s http://localhost:3001/api/admin/dashboard -H "Authorization: Bearer ${token}"`);
      console.log('Dashboard:', r.output);

      // 7. 测试速率限制
      console.log('\n=== 速率限制测试 ===');
      for (let i = 0; i < 12; i++) {
        r = await sshExec(conn, `curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/api/auth/login -X POST -H "Content-Type: application/json" -d '{"account":"admin","password":"wrong"}'`);
        process.stdout.write(`Attempt ${i+1}: ${r.output.trim()} `);
      }
      console.log('');
    }

    conn.end();
  } catch (error) {
    console.error('Error:', error);
    conn.end();
  }
}

main();