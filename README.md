# vps-proxy

A zero-dependency Node.js SOCKS5 + HTTP proxy server. Run it on your VPS to route traffic through your laptop's internet connection (or any upstream host) — useful for bots, scrapers, and apps that need a residential IP without a paid proxy service.

## Use case

```
VPS bot/app  →  vps-proxy (VPS)  →  SSH tunnel  →  laptop  →  real ISP IP
```

You pair this with an SSH reverse tunnel from your laptop to the VPS:

```bash
# On your laptop — expose your local SOCKS5 port to the VPS
ssh -R 20000:127.0.0.1:20000 user@your-vps
```

Then configure your VPS app to use `socks5://127.0.0.1:4930` (or the HTTP proxy at port 4931).

## Setup

```bash
git clone https://github.com/ahsaanfarooq/vps-proxy
cd vps-proxy
# No npm install needed — zero dependencies
pm2 start proxy.js --name vps-proxy
pm2 save
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `SOCKS5_PORT` | `4930` | SOCKS5 listen port |
| `HTTP_PORT` | `4931` | HTTP CONNECT proxy listen port |
| `BIND_HOST` | `0.0.0.0` | Interface to bind on |

## Protocol support

- **SOCKS5**: IPv4, IPv6, domain names. CONNECT only (TCP tunneling). No auth.
- **HTTP**: CONNECT (HTTPS tunnel) + plain HTTP forwarding.

SOCKS5 is for apps that support it natively (Telegram Desktop, Chrome via `--proxy-server`, curl with `-x socks5://`). The HTTP proxy is for Android's Wi-Fi proxy setting, which only supports HTTP proxies.

## License

MIT

## Author

**Ahsaan Farooq** — [ahsaanfarooq.tech](https://ahsaanfarooq.tech)
