# Running CertForge in a Proxmox LXC container

`create-ct.sh` makes an unprivileged Debian 13 container with Docker installed. Run it in a Proxmox
node's Shell (web UI → node → Shell):

```bash
bash create-ct.sh --ssh-key "$(cat ~/.ssh/id_ed25519.pub)"      # or paste your public key line
```

Then, on the container: copy or clone CertForge, create `.env` (see `docs/deployment.md`) and run
`docker compose up -d --build`. Keep `CERTFORGE_BIND=127.0.0.1` and publish through a reverse proxy or
`tailscale serve`, or set it to the container's address if you only need LAN access.

Notes:
- `nesting=1,keyctl=1` are required for Docker in an unprivileged container.
- Include the container in your Proxmox backup jobs: the `pgdata` and `appdata` Docker volumes live in
  its root filesystem (`/var/lib/docker/volumes`). See `docs/backup-restore.md`.
- Undo: `pct stop <ctid> && pct destroy <ctid>`.
