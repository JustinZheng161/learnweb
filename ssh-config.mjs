// Read deployment configuration without embedding host or account credentials.
export function loadSshConfig(env = process.env) {
  const settings = ['LEARNWEB_SSH_HOST', 'LEARNWEB_SSH_PORT', 'LEARNWEB_SSH_USER', 'LEARNWEB_SSH_PASSWORD'];
  const missing = settings.filter((name) => !env[name]?.trim());
  if (missing.length) throw new Error('Missing SSH environment variables: ' + missing.join(', '));
  const portText = env.LEARNWEB_SSH_PORT.trim();
  const port = Number(portText);
  if (!/^[0-9]{1,5}$/.test(portText) || port < 1 || port > 65535) {
    throw new Error('LEARNWEB_SSH_PORT must be an integer from 1 to 65535');
  }
  return {host: env.LEARNWEB_SSH_HOST.trim(), port, username: env.LEARNWEB_SSH_USER.trim(), password: env.LEARNWEB_SSH_PASSWORD};
}
