// Use reliable DNS for MongoDB Atlas SRV lookups (Windows/home routers often break querySrv).
const dns = require('dns')

const servers = process.env.MONGODB_DNS_SERVERS
  ? process.env.MONGODB_DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean)
  : process.platform === 'win32'
    ? ['8.8.8.8', '1.1.1.1']
    : null

if (servers?.length) {
  dns.setServers(servers)
}
