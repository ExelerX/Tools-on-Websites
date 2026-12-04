(() => {
  const pattern = /^[1-9][0-9]{0,19}$/;
  const hosts = new Set(['roblox.com', 'www.roblox.com']);
  const privateKeys = new Set(['privateserverlinkcode', 'linkcode', 'accesscode', 'gameinstanceid']);

  function placeId(value) {
    if (typeof value !== 'string') return null;
    const input = value.trim();
    if (pattern.test(input)) return input;
    try {
      const url = new URL(/^(www\.)?roblox\.com\//i.test(input) ? 'https://' + input : input);
      if (url.protocol !== 'https:' || !hosts.has(url.hostname) || url.username || url.password || url.port) return null;
      if ([...url.searchParams.keys()].some(key => privateKeys.has(key.toLowerCase()))) return null;
      const id = /^\/games\/([0-9]+)(?:\/|$)/.exec(url.pathname)?.[1];
      return pattern.test(id ?? '') ? id : null;
    } catch { return null; }
  }

  window.RobloxPublicPlace = Object.freeze({
    placeId,
    webLink: id => 'https://www.roblox.com/games/' + id,
    appLink: id => 'roblox://placeId=' + id
  });
})();
