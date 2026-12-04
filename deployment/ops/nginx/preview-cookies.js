// Preview ingress (owner-approved, Courtney): drop the production Better Auth session cookies before the request
// reaches the preview app. Matching is at the cookie-name boundary: the prefix ends with a dot, so a longer name
// never matches. Everything else passes unchanged and in order: the preview's own
// __Secure-better-auth-preview-sophomores-co.* cookies, the gate cookies (__Host-sophomores-preview and
// __Secure-sophomores-preview) and the default __Secure-better-auth.* cookies used when SHOP_HOST is unset.
var STRIPPED_PREFIX = '__Secure-better-auth-sophomores-co.';

function cookiePairs(r) {
    var raw = r.headersIn.cookie;
    if (raw === undefined || raw === '') return [];
    if (Array.isArray(raw)) raw = raw.join('; ');
    return raw.split(';');
}

function previewCookies(r) {
    var kept = [];
    var pairs = cookiePairs(r);
    for (var i = 0; i < pairs.length; i++) {
        var pair = pairs[i].trim();
        if (pair === '') continue;
        var name = pair.split('=')[0];
        if (name.indexOf(STRIPPED_PREFIX) === 0) continue;
        kept.push(pair);
    }
    return kept.join('; ');
}

export default { previewCookies };
