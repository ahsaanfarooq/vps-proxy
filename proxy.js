const net = require('net');

const SOCKS5_PORT = Number(process.env.SOCKS5_PORT || 4930);
const HTTP_PORT   = Number(process.env.HTTP_PORT   || 4931);
const HOST        = process.env.BIND_HOST || '0.0.0.0';

const server = net.createServer((socket) => {
  socket.once('data', (data) => {
    // Expect SOCKS5
    if (data[0] !== 0x05) {
      socket.destroy();
      return;
    }

    // Handshake: accept with no authentication (0x00)
    socket.write(Buffer.from([0x05, 0x00]));

    socket.once('data', (req) => {
      // req[0] = version, req[1] = cmd, req[2] = reserved, req[3] = atyp
      if (req[0] !== 0x05 || req[1] !== 0x01) {
        // Only support CONNECT command
        socket.write(Buffer.from([0x05, 0x07, 0x00, 0x01, 0, 0, 0, 0, 0, 0]));
        socket.destroy();
        return;
      }

      let host, port;
      const atyp = req[3];

      if (atyp === 0x01) {
        // IPv4
        host = `${req[4]}.${req[5]}.${req[6]}.${req[7]}`;
        port = req.readUInt16BE(8);
      } else if (atyp === 0x03) {
        // Domain name
        const len = req[4];
        host = req.slice(5, 5 + len).toString();
        port = req.readUInt16BE(5 + len);
      } else if (atyp === 0x04) {
        // IPv6
        const parts = [];
        for (let i = 0; i < 8; i++) parts.push(req.readUInt16BE(4 + i * 2).toString(16));
        host = parts.join(':');
        port = req.readUInt16BE(20);
      } else {
        socket.write(Buffer.from([0x05, 0x08, 0x00, 0x01, 0, 0, 0, 0, 0, 0]));
        socket.destroy();
        return;
      }

      const target = net.createConnection(port, host, () => {
        // Success response
        socket.write(Buffer.from([0x05, 0x00, 0x00, 0x01, 0, 0, 0, 0, 0, 0]));
        target.pipe(socket);
        socket.pipe(target);
        console.log(`[+] ${new Date().toISOString()} — Connected to ${host}:${port}`);
      });

      target.on('error', (err) => {
        console.error(`[-] Failed to connect to ${host}:${port} — ${err.message}`);
        socket.write(Buffer.from([0x05, 0x04, 0x00, 0x01, 0, 0, 0, 0, 0, 0]));
        socket.destroy();
      });

      socket.on('error', () => target.destroy());
      target.on('close', () => socket.destroy());
      socket.on('close', () => target.destroy());
    });
  });

  socket.on('error', () => {});
});

server.listen(SOCKS5_PORT, HOST, () => {
  console.log('========================================');
  console.log(`  vps-proxy`);
  console.log(`  SOCKS5 : ${HOST}:${SOCKS5_PORT}  (Telegram, apps, bots)`);
  console.log(`  HTTP   : ${HOST}:${HTTP_PORT} (Android Wi-Fi settings)`);
  console.log('========================================');
  console.log('Ready to accept connections...\n');
});

server.on('error', (err) => {
  console.error('SOCKS5 server error:', err.message);
});

// ── HTTP Proxy (for Android Wi-Fi system proxy setting) ──────────────────────

const httpServer = net.createServer((socket) => {
  socket.once('data', (data) => {
    const request = data.toString();
    const firstLine = request.split('\r\n')[0];

    if (request.startsWith('CONNECT')) {
      // HTTPS — tunnel mode
      const match = firstLine.match(/^CONNECT ([^:]+):(\d+)/);
      if (!match) { socket.destroy(); return; }

      const host = match[1];
      const port = parseInt(match[2], 10);

      const target = net.createConnection(port, host, () => {
        socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
        target.pipe(socket);
        socket.pipe(target);
        console.log(`[HTTP] ${new Date().toISOString()} — HTTPS tunnel to ${host}:${port}`);
      });

      target.on('error', (err) => {
        console.error(`[HTTP] Failed tunnel to ${host}:${port} — ${err.message}`);
        socket.write('HTTP/1.1 502 Bad Gateway\r\n\r\n');
        socket.destroy();
      });

      socket.on('error', () => target.destroy());
      target.on('close', () => socket.destroy());
      socket.on('close', () => target.destroy());

    } else {
      // Plain HTTP — forward the request
      const match = firstLine.match(/^[A-Z]+ http:\/\/([^/:]+)(?::(\d+))?(\/[^ ]*)?/);
      if (!match) { socket.destroy(); return; }

      const host = match[1];
      const port = match[2] ? parseInt(match[2], 10) : 80;

      const target = net.createConnection(port, host, () => {
        target.write(data);
        target.pipe(socket);
        socket.pipe(target);
        console.log(`[HTTP] ${new Date().toISOString()} — HTTP request to ${host}:${port}`);
      });

      target.on('error', (err) => {
        console.error(`[HTTP] Failed to ${host}:${port} — ${err.message}`);
        socket.write('HTTP/1.1 502 Bad Gateway\r\n\r\n');
        socket.destroy();
      });

      socket.on('error', () => target.destroy());
      target.on('close', () => socket.destroy());
      socket.on('close', () => target.destroy());
    }
  });

  socket.on('error', () => {});
});

httpServer.listen(HTTP_PORT, HOST, () => {
  console.log(`[HTTP] Proxy listening on ${HOST}:${HTTP_PORT}`);
});

httpServer.on('error', (err) => {
  console.error('HTTP proxy server error:', err.message);
});
