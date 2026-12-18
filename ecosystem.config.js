/* Đăng ký cổng localhost qua pm2 / pm2-manager */
module.exports = {
  apps: [{
    name: 'piano-melody',
    script: 'server.js',
    cwd: __dirname,
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    watch: false,
    max_memory_restart: '200M',
    env: { PORT: 4173, NODE_ENV: 'production' }
  }]
};
