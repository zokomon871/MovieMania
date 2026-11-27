import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isPrivateIpAddress, validateUrlSyntax } from '../src/lib/urlSecurity.ts';

describe('urlSecurity SSRF guards', () => {
  it('detects private, loopback, and metadata IPv4 addresses', () => {
    assert.equal(isPrivateIpAddress('127.0.0.1'), true);
    assert.equal(isPrivateIpAddress('10.0.0.5'), true);
    assert.equal(isPrivateIpAddress('172.16.4.1'), true);
    assert.equal(isPrivateIpAddress('192.168.1.10'), true);
    assert.equal(isPrivateIpAddress('169.254.169.254'), true);
    assert.equal(isPrivateIpAddress('0.0.0.0'), true);
  });

  it('detects private IPv6 and mapped IPv4 addresses', () => {
    assert.equal(isPrivateIpAddress('::1'), true);
    assert.equal(isPrivateIpAddress('fe80::1'), true);
    assert.equal(isPrivateIpAddress('fc00::1'), true);
    assert.equal(isPrivateIpAddress('::ffff:127.0.0.1'), true);
    assert.equal(isPrivateIpAddress('::ffff:192.168.0.1'), true);
  });

  it('allows public IPv4 addresses', () => {
    assert.equal(isPrivateIpAddress('8.8.8.8'), false);
    assert.equal(isPrivateIpAddress('1.1.1.1'), false);
    assert.equal(isPrivateIpAddress('151.101.1.69'), false);
  });

  it('blocks non-http protocols, credentials, localhost, and private literals', () => {
    assert.equal(validateUrlSyntax('file:///etc/passwd').ok, false);
    assert.equal(validateUrlSyntax('ftp://example.com/stream.m3u8').ok, false);
    assert.equal(validateUrlSyntax('http://user:pass@example.com/live.m3u8').ok, false);
    assert.equal(validateUrlSyntax('http://localhost:3000/api/stats').ok, false);
    assert.equal(validateUrlSyntax('http://127.0.0.1:27019/').ok, false);
    assert.equal(validateUrlSyntax('http://169.254.169.254/latest/meta-data/').ok, false);
    assert.equal(validateUrlSyntax('http://service.internal/feed.m3u8').ok, false);
  });

  it('accepts valid public stream URLs', () => {
    const res = validateUrlSyntax('https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8');
    assert.equal(res.ok, true);
  });
});
