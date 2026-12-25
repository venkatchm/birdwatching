#!/usr/bin/python3 -I
"""On-demand Mac preview for a phone on the same trusted Wi-Fi network."""
from functools import partial
from http.cookies import SimpleCookie, CookieError
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import IPv4Address, IPv4Network
from pathlib import Path
from secrets import token_urlsafe
from subprocess import run, DEVNULL
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
import sys

ROOT = Path(__file__).resolve().parent / "dist"
TICKET = token_urlsafe(18)
PRIVATE = [IPv4Network(cidr) for cidr in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")]


def wifi_ip():
    for interface in ("en0", "en1", "en2"):
        address = run(["/usr/sbin/ipconfig", "getifaddr", interface],
                      capture_output=True, text=True).stdout.strip()
        if address and any(IPv4Address(address) in network for network in PRIVATE):
            return address
    sys.exit("Join your home Wi-Fi network on both the Mac and the iPhone, then open this shortcut again.")


class Preview(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def send_head(self):
        ip, port = self.server.server_address
        if self.headers.get("Host") != f"{ip}:{port}":
            return self.send_error(403)
        if self.path == "/join/" + TICKET:
            self.send_response(303)
            self.send_header("Set-Cookie", f"firstlight_{port}={TICKET}; HttpOnly; Path=/; SameSite=Lax")
            self.send_header("Location", "/?walk=grove")
            self.end_headers()
            return None
        try:
            cookie = SimpleCookie(self.headers.get("Cookie", ""))[f"firstlight_{port}"]
            if cookie.value != TICKET:
                return self.send_error(403)
        except (CookieError, KeyError):
            return self.send_error(403)
        if urlsplit(self.path).path == "/":
            self.path = "/index.html"
        dest = Path(self.translate_path(self.path)).resolve()
        if not dest.is_relative_to(ROOT) or not dest.is_file():
            return self.send_error(404)
        return super().send_head()


# Generate the QR locally with the system frameworks. The typed link also
# works on a Mac without the Swift command-line tools.
QR = """
import AppKit
import CoreImage
let code = CIFilter(name:"CIQRCodeGenerator")!
code.setValue(CommandLine.arguments[1].data(using:.utf8), forKey:"inputMessage")
let image = code.outputImage!.transformed(by:CGAffineTransform(scaleX:12,y:12))
let blank = CIImage(color:.white).cropped(to:image.extent.insetBy(dx:-48,dy:-48))
let padded = image.composited(over:blank)
let bitmap = NSBitmapImageRep(cgImage:CIContext().createCGImage(padded,from:padded.extent)!)
try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:CommandLine.arguments[2]))
"""


def main():
    if not (ROOT / "index.html").is_file():
        sys.exit("The local game build is missing. Run npm run build in the game folder.")
    ip = "127.0.0.1" if "--loopback" in sys.argv else wifi_ip()
    handler = partial(Preview, directory=str(ROOT))
    with ThreadingHTTPServer((ip, 0), handler) as server, TemporaryDirectory() as temp:
        url = f"http://{ip}:{server.server_port}/join/{TICKET}"
        print("\nFirst Light  ·  Flooded grove\n\nOn the same Wi-Fi, scan the QR with your iPhone camera or open this link in Safari.\n")
        print(url, flush=True)
        print("\nThis serves the game on your local network until you press Control+C.\n"
              "Your preview journal is separate from GitHub Pages. Save any photos you want to keep.\n", flush=True)
        if "--no-open" not in sys.argv:
            image = Path(temp) / "First Light.png"
            result = run(["/usr/bin/xcrun", "swift", "-e", QR, url, str(image)], stderr=DEVNULL)
            if result.returncode == 0:
                run(["/usr/bin/open", str(image)])
            else:
                print("Use the link above. The QR preview was unavailable.")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nPreview stopped.")


if __name__ == "__main__":
    main()
