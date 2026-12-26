set -eu
cd /www/wwwroot/home.irun.top
test "$(id -un)" = www
api=https://api.github.com/repos/zhangjinteng/zjt-home/contents
poll=$(date +%s)
fetch() {
  curl -fsS --connect-timeout 8 --max-time 40 --max-filesize "$2" \
    -H "Accept: application/vnd.github.raw+json" -H "Cache-Control: no-cache" \
    "$api/$1?ref=home-live&poll=$poll"
}
checksum() {
  sha256sum "$1" | cut -d " " -f 1
}
expected=$(fetch index.sha256 256)
echo "$expected" | grep -Eq "^[0-9a-f]{64}$"
test "${#expected}" -eq 64
if test -f index.html && test "$(checksum index.html)" = "$expected"; then
  echo "Up to date: $expected"
  exit 0
fi
tmp=$(mktemp ./.home-XXXXXXXXXX)
trap "rm -f -- $tmp" EXIT
fetch index.html 10485760 > "$tmp"
test "$(checksum "$tmp")" = "$expected" || { echo "SHA-256 mismatch, keeping current site" >&2; exit 1; }
grep -qi "<!doctype html>" "$tmp"
grep -qi "</html>" "$tmp"
chmod 0644 "$tmp"
mv -fT -- "$tmp" index.html
echo "Published home.irun.top $expected"
