# vps-proxy

A SOCKS5 and HTTP proxy server in one Node.js file, with no dependencies. Traffic exits from the machine it runs on.

## Warning: there is no login

By default it listens on all network interfaces, so anyone reaching the ports can use your connection. Set `BIND_HOST=127.0.0.1` or block the ports in your firewall.

## Run

```bash
git clone https://github.com/ahsaanfarooq/vps-proxy
cd vps-proxy
BIND_HOST=127.0.0.1 node proxy.js
```

| Variable | Default | Meaning |
|---|---|---|
| `SOCKS5_PORT` | `4930` | SOCKS5 port |
| `HTTP_PORT` | `4931` | HTTP proxy port |
| `BIND_HOST` | `0.0.0.0` | Address to listen on |

## Use your laptop's connection from a server

Run the proxy on the laptop, then open a reverse tunnel from the laptop:

```bash
ssh -N -R 4930:127.0.0.1:4930 user@your-server
```

Programs on the server can now use `socks5://127.0.0.1:4930`.

## What it supports

- SOCKS5 CONNECT with IPv4, IPv6 and domain names. No UDP.
- HTTP CONNECT and plain HTTP requests

It cannot forward to another proxy.

## License

MIT. See [LICENSE](LICENSE).

## Author

Ahsaan Farooq, [ahsaanfarooq.tech](https://ahsaanfarooq.tech)
