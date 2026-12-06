#!/bin/bash
# Einmalig mit sudo auf brand-ubuntu: Dauerbetrieb, Boot-Reihenfolge, NAS-Backup. Mehrfach ausführbar.
#   sudo bash ~/source/oryn-ai-portal/linux/scripts/linux-host-setup.sh
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Bitte mit sudo starten"; exit 1; }
U=brand; REPO=/home/$U/source/oryn-ai-portal

echo "== 1. Kein Suspend/Ruhezustand"
systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target >/dev/null

echo "== 2. Boot: Ubuntu zuerst, GRUB-Menü 5 s mit Windows, iommu=pt"
UB=$(efibootmgr | sed -n 's/^Boot\([0-9A-F]\{4\}\)\* Ubuntu.*/\1/p' | head -1)
WIN=$(efibootmgr | sed -n 's/^Boot\([0-9A-F]\{4\}\)\* Windows Boot Manager.*/\1/p' | head -1)
REST=$(efibootmgr | sed -n 's/^BootOrder: //p' | tr ',' '\n' | { grep -vxE "$UB|$WIN" || true; } | paste -sd, -)
efibootmgr -o "$(echo "$UB,$WIN${REST:+,$REST}")" >/dev/null
cat > /etc/default/grub.d/99-oryn.cfg <<CFG
GRUB_TIMEOUT_STYLE=menu
GRUB_TIMEOUT=5
GRUB_DISABLE_OS_PROBER=false
GRUB_RECORDFAIL_TIMEOUT=5
# IOMMU-Passthrough: GPU-Zugriffe auf Host-RAM ohne Übersetzung (radiance: 10-21 % mehr Prefill, kein P2P bei x4-Slot)
GRUB_CMDLINE_LINUX_DEFAULT="\$GRUB_CMDLINE_LINUX_DEFAULT iommu=pt"
CFG
apt-get install -y -qq os-prober cifs-utils >/dev/null
update-grub 2>&1 | grep -iE 'windows|found' || true
# "Neustart in Windows" ohne Passwort: nur genau dieser Befehl
echo "$U ALL=(root) NOPASSWD: /usr/bin/efibootmgr --bootnext $WIN" > /etc/sudoers.d/oryn-reboot-windows
chmod 440 /etc/sudoers.d/oryn-reboot-windows; visudo -cq
sed -i "s/--bootnext [0-9A-F]\{4\}/--bootnext $WIN/" /home/$U/.local/share/applications/neustart-windows.desktop 2>/dev/null || true

echo "== 3. NAS-Backup (//brandian/adrian -> /mnt/nas-backup)"
CRED=/etc/oryn-nas.cred
if [ ! -s $CRED ]; then
  read -rp "NAS-Benutzer: " NU; read -rsp "NAS-Passwort: " NP; echo
  printf 'username=%s\npassword=%s\n' "$NU" "$NP" > $CRED; chmod 600 $CRED
fi
mkdir -p /mnt/nas-backup
grep -q '/mnt/nas-backup' /etc/fstab || echo "//brandian/adrian /mnt/nas-backup cifs credentials=$CRED,uid=$U,gid=$U,vers=3.0,_netdev,nofail,x-systemd.automount,x-systemd.idle-timeout=600 0 0" >> /etc/fstab
systemctl daemon-reload; systemctl restart remote-fs.target
cat > /etc/systemd/system/oryn-backup.service <<UNIT
[Unit]
Description=Oryn-Backup aufs NAS
Wants=network-online.target
After=network-online.target docker.service
[Service]
Type=oneshot
User=$U
SupplementaryGroups=docker
ExecStart=$REPO/linux/scripts/backup-to-nas.sh
UNIT
cat > /etc/systemd/system/oryn-backup.timer <<UNIT
[Unit]
Description=Oryn-Backup täglich 03:00
[Timer]
OnCalendar=*-*-* 03:00
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload; systemctl enable --now oryn-backup.timer >/dev/null
ls /mnt/nas-backup >/dev/null && echo "NAS ok" || echo "NAS NICHT erreichbar – Zugangsdaten in $CRED prüfen"
echo "iommu=pt wirkt nach dem nächsten Neustart (prüfen: grep -o iommu=pt /proc/cmdline)"
echo "Fertig. Test-Backup: sudo systemctl start oryn-backup.service"
