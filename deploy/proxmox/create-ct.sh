#!/usr/bin/env bash
# Create a Debian 13 LXC container on a Proxmox VE node, ready to run CertForge with Docker Compose.
#
#   bash create-ct.sh --ssh-key "ssh-ed25519 AAAA... you@host"   [options]
#
# Options (all optional except --ssh-key):
#   --ctid N          container ID (default: next free ID in the cluster)
#   --hostname NAME   default: certforge
#   --storage NAME    rootfs storage (default: local-lvm if present, else first storage that holds containers)
#   --bridge NAME     default: vmbr0
#   --vlan N          VLAN tag for the NIC (default: none, untagged on the bridge)
#   --ip CIDR,gw=IP   static address, e.g. 192.168.1.60/24,gw=192.168.1.1 (default: DHCP)
#   --disk GB         default: 16      --memory MB  default: 2048      --cores N  default: 2
#
# What it does: downloads the Debian 13 template if needed, creates an UNPRIVILEGED container with
# nesting+keyctl (required for Docker), installs Docker Engine + Compose from Docker's apt repository,
# allows root SSH login with the given public key ONLY (no password is set), and prints the IP.
# It changes nothing else on the node. Undo: pct stop <ctid> && pct destroy <ctid>
set -euo pipefail

SSH_KEY="" CTID="" NAME="certforge" STORAGE="" BRIDGE="vmbr0" VLAN="" IPCFG="dhcp" DISK=16 MEMORY=2048 CORES=2
while [ $# -gt 0 ]; do
  case "$1" in
    --ssh-key) SSH_KEY="$2"; shift 2 ;;
    --ctid) CTID="$2"; shift 2 ;;
    --hostname) NAME="$2"; shift 2 ;;
    --storage) STORAGE="$2"; shift 2 ;;
    --bridge) BRIDGE="$2"; shift 2 ;;
    --vlan) VLAN="$2"; shift 2 ;;
    --ip) IPCFG="$2"; shift 2 ;;
    --disk) DISK="$2"; shift 2 ;;
    --memory) MEMORY="$2"; shift 2 ;;
    --cores) CORES="$2"; shift 2 ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
done

die() { echo "ERROR: $*" >&2; exit 1; }
command -v pct >/dev/null || die "Run this on a Proxmox VE node (pct not found)."
[ "$(id -u)" = 0 ] || die "Run as root (the node Shell in the Proxmox web UI is root)."
case "$SSH_KEY" in ssh-ed25519\ *|ssh-rsa\ *|ecdsa-sha2-*) ;; *) die "--ssh-key must be an OpenSSH public key line." ;; esac

[ -n "$CTID" ] || CTID="$(pvesh get /cluster/nextid)"
if pct status "$CTID" >/dev/null 2>&1 || qm status "$CTID" >/dev/null 2>&1; then die "ID $CTID is already in use."; fi

if [ -z "$STORAGE" ]; then
  if pvesm status --content rootdir 2>/dev/null | awk 'NR>1 && $3=="active"{print $1}' | grep -qx local-lvm; then STORAGE=local-lvm
  else STORAGE="$(pvesm status --content rootdir | awk 'NR>1 && $3=="active"{print $1; exit}')"; fi
fi
[ -n "$STORAGE" ] || die "No active storage for containers found; pass --storage."
AVAIL_KB="$(pvesm status --storage "$STORAGE" | awk 'NR==2{print $6}')"
[ -n "$AVAIL_KB" ] && [ "$AVAIL_KB" -gt $((DISK * 1024 * 1024 + 2 * 1024 * 1024)) ] || die "Storage $STORAGE has less than $((DISK + 2)) GB free."

TPL_STORE="$(pvesm status --content vztmpl | awk 'NR>1 && $3=="active"{print $1; exit}')"
[ -n "$TPL_STORE" ] || die "No storage with content type 'vztmpl' (container templates)."
echo "==> Looking up the Debian 13 template"
pveam update >/dev/null
TPL="$(pveam available --section system | awk '{print $2}' | grep -E '^debian-13-standard_.*_amd64\.tar\.(zst|xz|gz)$' | sort -V | tail -1)"
[ -n "$TPL" ] || die "Debian 13 template not found in pveam."
if ! pveam list "$TPL_STORE" | grep -q "$TPL"; then
  echo "==> Downloading $TPL to $TPL_STORE"
  pveam download "$TPL_STORE" "$TPL"
fi

NET="name=eth0,bridge=$BRIDGE,ip=$IPCFG,firewall=1"
[ -n "$VLAN" ] && NET="$NET,tag=$VLAN"
KEYFILE="$(mktemp)"; trap 'rm -f "$KEYFILE"' EXIT
printf '%s\n' "$SSH_KEY" > "$KEYFILE"

echo "==> Creating CT $CTID ($NAME) on $STORAGE: ${CORES} cores, ${MEMORY} MB, ${DISK} GB"
pct create "$CTID" "$TPL_STORE:vztmpl/$TPL" \
  --hostname "$NAME" --ostype debian --unprivileged 1 --features nesting=1,keyctl=1 \
  --cores "$CORES" --memory "$MEMORY" --swap 512 --rootfs "$STORAGE:$DISK" \
  --net0 "$NET" --onboot 1 --ssh-public-keys "$KEYFILE" \
  --tags "certforge;docker" --description "CertForge (Docker Compose). Created by deploy/proxmox/create-ct.sh"
pct start "$CTID"

echo "==> Waiting for the network"
IP=""
for _ in $(seq 1 60); do
  IP="$(pct exec "$CTID" -- sh -c "ip -4 -o addr show dev eth0 | awk '{print \$4}' | cut -d/ -f1" 2>/dev/null || true)"
  [ -n "$IP" ] && pct exec "$CTID" -- sh -c 'getent hosts deb.debian.org >/dev/null' 2>/dev/null && break
  sleep 2
done
[ -n "$IP" ] || die "Container has no IPv4 address after 2 minutes (check DHCP/VLAN). CT $CTID was left for inspection."

echo "==> Installing Docker Engine and Compose inside CT $CTID"
pct exec "$CTID" -- bash -euo pipefail -c '
  export DEBIAN_FRONTEND=noninteractive
  # The node session may pass a locale (e.g. en_US.UTF-8) the fresh template lacks.
  export LANG=C.UTF-8 LC_ALL=C.UTF-8
  unset LANGUAGE
  apt-get update -qq
  apt-get install -y -qq ca-certificates curl openssh-server >/dev/null
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian $VERSION_CODENAME stable" > /etc/apt/sources.list.d/docker.list
  apt-get update -qq
  apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin git >/dev/null
  # Key-only root SSH; no password is set on this container.
  sed -i "s/^#\?PermitRootLogin.*/PermitRootLogin prohibit-password/; s/^#\?PasswordAuthentication.*/PasswordAuthentication no/" /etc/ssh/sshd_config
  systemctl enable --now ssh docker >/dev/null
  systemctl restart ssh
'

echo "==> Checking that Docker can run containers here"
if pct exec "$CTID" -- docker run --rm hello-world >/dev/null 2>&1; then
  DOCKER_OK=yes
else
  DOCKER_OK=no
fi

cat <<MSG

CT $CTID ($NAME) is ready.
  IPv4:    $IP
  Docker:  $( [ "$DOCKER_OK" = yes ] && echo "working" || echo "FAILED a test run - run 'pct exec $CTID -- docker run --rm hello-world' to see why" )
  Login:   ssh root@$IP   (key only)
  Undo:    pct stop $CTID && pct destroy $CTID
MSG
