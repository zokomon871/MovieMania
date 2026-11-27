import dns from 'node:dns/promises';
import net from 'node:net';

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return null;
  }
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

export function isPrivateIpAddress(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();

  // Strip IPv6 zone ID if present
  const cleanIp = normalized.split('%')[0];

  // Check IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1)
  if (cleanIp.startsWith('::ffff:')) {
    const mapped = cleanIp.slice(7);
    if (net.isIPv4(mapped)) return isPrivateIpAddress(mapped);
  }

  if (net.isIPv4(cleanIp)) {
    const num = ipv4ToInt(cleanIp);
    if (num === null) return true;

    const inRange = (cidrBase: string, maskBits: number) => {
      const base = ipv4ToInt(cidrBase);
      if (base === null) return false;
      const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
      return (num & mask) === (base & mask);
    };

    return (
      inRange('0.0.0.0', 8) || // Current network
      inRange('10.0.0.0', 8) || // Private RFC1918
      inRange('100.64.0.0', 10) || // CGNAT
      inRange('127.0.0.0', 8) || // Loopback
      inRange('169.254.0.0', 16) || // Link-local / Cloud metadata
      inRange('172.16.0.0', 12) || // Private RFC1918
      inRange('192.168.0.0', 16) || // Private RFC1918
      inRange('224.0.0.0', 4) || // Multicast
      inRange('240.0.0.0', 4) // Reserved
    );
  }

  if (net.isIPv6(cleanIp)) {
    if (cleanIp === '::' || cleanIp === '::1') return true;
    if (cleanIp.startsWith('fc') || cleanIp.startsWith('fd')) return true; // Unique local
    if (cleanIp.startsWith('fe8') || cleanIp.startsWith('fe9') || cleanIp.startsWith('fea') || cleanIp.startsWith('feb')) {
      return true; // Link-local fe80::/10
    }
    if (cleanIp.startsWith('ff')) return true; // Multicast
  }

  return false;
}

export function validateUrlSyntax(rawUrl: string): { ok: true; url: URL } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'Invalid URL' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only HTTP/HTTPS URLs are permitted' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'URL credentials are not permitted' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return { ok: false, reason: 'Local or internal hostnames are blocked' };
  }

  if (net.isIP(host) && isPrivateIpAddress(host)) {
    return { ok: false, reason: 'Private IP addresses are blocked' };
  }

  return { ok: true, url: parsed };
}

export async function validateExternalStreamUrl(
  rawUrl: string
): Promise<{ ok: true; url: URL } | { ok: false; reason: string }> {
  const syntax = validateUrlSyntax(rawUrl);
  if (!syntax.ok) return syntax;

  const host = syntax.url.hostname;
  if (net.isIP(host)) {
    return syntax;
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (records.length === 0) {
      return { ok: false, reason: 'Hostname could not be resolved' };
    }
    for (const rec of records) {
      if (isPrivateIpAddress(rec.address)) {
        return { ok: false, reason: 'Resolved IP address is in a blocked private range' };
      }
    }
  } catch {
    return { ok: false, reason: 'DNS resolution failed' };
  }

  return syntax;
}
