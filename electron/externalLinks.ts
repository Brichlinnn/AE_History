const ALLOWED_HOSTS = new Set([
  'en.wikipedia.org',
  'simple.wikipedia.org',
  'commons.wikimedia.org',
  'www.britannica.com',
  'www.parliament.uk',
  'www.royal.uk',
  'www.gov.uk',
  'www.nationalarchives.gov.uk',
  'www.bl.uk',
  'www.bbc.co.uk',
  'www.bbc.com',
  'www.english-heritage.org.uk',
  'www.historicengland.org.uk',
  'www.archives.gov',
  'www.loc.gov',
  'www.whitehouse.gov',
  'www.nps.gov',
  'www.si.edu',
  'www.smithsonianmag.com',
  'www.history.com',
  'www.nasa.gov',
  'www.jfklibrary.org',
  'www.reaganlibrary.gov',
  'www.monticello.org',
  'www.mountvernon.org',
  'www.battlefields.org',
  'www.constitutioncenter.org',
  'www.naacp.org',
  'www.nobelprize.org',
]);

export function isAllowedExternalUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string' || rawUrl.length > 2048) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_HOSTS.has(host)) return true;
    // The About/Sources dialog exposes the project's own repository, issues
    // and releases. Keep GitHub access scoped to that project path.
    return host === 'github.com' && /^\/Brichlinnn\/AE_History(?:\/|$)/i.test(parsed.pathname);
  } catch {
    return false;
  }
}
