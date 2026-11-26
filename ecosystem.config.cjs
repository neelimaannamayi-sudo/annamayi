// PM2 process file: keeps the site running and restarts it after a crash or a server reboot.
//   npm install -g pm2
//   pm2 start ecosystem.config.cjs && pm2 save && pm2 startup
module.exports = {
  apps: [{
    name: "annamayi",
    script: "node_modules/next/dist/bin/next",
    args: "start -p 3000",
    cwd: __dirname,
    env: { NODE_ENV: "production" },
    max_memory_restart: "700M",
  }],
};
