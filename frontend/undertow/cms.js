// The studio CMS still owns the active offers, services and contact details.
// Keep the local data as the fallback if the content endpoint is unavailable.
let whatsapp = 'https://wa.me/9609401011';
const entities = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
const escapeText = s => String(s ?? '').replace(/[&<>"']/g, ch => entities[ch]);

function offer(p, index) {
  const keys = new Map(Object.entries({
    logo:'logo', file:'paper', jersey:'jersey', image:'print',
    post:'posts', reel:'reels', strategy:'strategy'
  }));
  const features = {};
  for (const item of p.deliverables) {
    const key = keys.get(item.iconKey) || 'other';
    const value = escapeText(item.text);
    const combined = features[key] ? features[key][1] + ' · ' + value : value;
    features[key] = [combined,combined];
  }
  return {
    id: /^[a-z0-9-]+$/.test(p.id) ? p.id : 'offer-'+index,
    name: String(p.name),
    title: escapeText(p.name.replace(/ Package$/i,'').replace('Social Media Management','Social Media')),
    price: escapeText(p.price), currency: escapeText(p.currency), recommended: Boolean(p.featured), features
  };
}

function connectContact(c) {
  if (!c) return;
  if (/^https:\/\/wa\.me\/[0-9]+$/.test(c.whatsappUrl)) {
    whatsapp = c.whatsappUrl;
    $('footer a[href^="https://wa.me/"]').href = whatsapp;
    $('.invitation .label').lastChild.textContent = ' Malé, Maldives · +' + whatsapp.split('/').pop();
  }
  if (/^https:\/\/t\.me\//.test(c.telegramUrl)) $('footer a[href^="https://t.me/"]').href = c.telegramUrl;
  if (c.email) {
    const email = $('footer a[href^="mailto:"]');
    email.href = 'mailto:' + c.email;
    email.textContent = c.email;
  }
  if (/^https:\/\/(www\.)?instagram\.com\//.test(c.instagramUrl)) {
    const ig = $('footer .base a');
    ig.href = c.instagramUrl;
    if (c.instagramHandle) ig.firstChild.textContent = c.instagramHandle + ' ';
  }
}

async function connectStudio() {
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), 3000);
  try {
    const response = await fetch('/api/content', {signal:request.signal});
    if (!response.ok) return;
    const data = await response.json();
    if (data.seo?.title) document.title = data.seo.title;
    if (data.seo?.description) $('meta[name="description"]').content = data.seo.description;
    connectContact(data.contact);
    if (data.services?.length) {
      const current = data.services.map(s => [escapeText(s.title), escapeText(s.description)]);
      services.splice(0,services.length,...current);
      renderServices();
      rows.splice(0,rows.length,...document.querySelectorAll('#service-list details'));
      updateScrollScenes();
    }
    if (data.packages?.length) {
      const current = data.packages.map(offer);
      packages.splice(0,packages.length,...current);
    }
  } catch (error) {
    console.warn('Using bundled studio content.', error.message);
  } finally {
    clearTimeout(timeout);
    renderPackages();
  }
}
connectStudio();
