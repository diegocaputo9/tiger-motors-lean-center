// Writes crawlable static HTML into modules.html (#library) and past-tas.html (#aGrid) from the data files,
// plus their JSON-LD. The pages' own scripts replace this markup on load, so visitors see no change.
// Run after editing modules-data.js or past-tas-data.js:  node tools/seo-prerender.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
function load(file){ const c = {document:{addEventListener(){}}, localStorage:{getItem(){return null}, setItem(){}}}; c.window = c; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), c); return c; }
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function put(file, startTag, html){
  let s = fs.readFileSync(path.join(root, file), 'utf8');
  const i = s.indexOf(startTag); if (i < 0) throw new Error(file + ': ' + startTag);
  const j = s.indexOf('</div>', i);
  // the container is empty or holds a previous prerender (only <section>/<a>/<h3>/<p>/<ul>/<li> inside, no nested div)
  s = s.slice(0, i + startTag.length) + html + s.slice(j);
  fs.writeFileSync(path.join(root, file), s);
}
function ld(file, id, obj){
  let s = fs.readFileSync(path.join(root, file), 'utf8');
  const tag = '<script type="application/ld+json" id="' + id + '">' + JSON.stringify(obj) + '</script>';
  const re = new RegExp('<script type="application/ld\\+json" id="' + id + '">[\\s\\S]*?</script>');
  s = re.test(s) ? s.replace(re, tag) : s.replace('</head>', tag + '\n</head>');
  fs.writeFileSync(path.join(root, file), s);
}
const ORG = {'@type':'EducationalOrganization','@id':'https://tigermotorslean.com/#org','name':'Tiger Motors Lean Education Center','url':'https://tigermotorslean.com/'};

// ---- modules
const TM = load('modules-data.js').TM;
const mods = TM.M.filter(m => m.items && m.items.length);
const libHtml = mods.map(m => {
  const items = m.items.slice().sort((a, b) => (a.step || 99) - (b.step || 99));
  return '<section class="mod-static"><h3>' + esc(m.n) + ' · ' + esc(m.name) + '</h3><p>' + esc(m.role || '') + '. Lean manufacturing ' + esc(m.name) +
    ' module: lectures, readings, 360° videos and hands-on lab activities.</p><ul>' +
    items.map(it => '<li><a href="' + esc(it.url || '#') + '">' + esc(TM.TYPES[it.type] ? TM.TYPES[it.type].label : it.type) + ': ' + esc(it.title) + '</a></li>').join('') + '</ul></section>';
}).join('');
put('modules.html', '<div id="library">', libHtml);
ld('modules.html', 'ld-courses', {'@context':'https://schema.org','@type':'ItemList','name':'Lean Manufacturing Learning Modules','itemListElement':
  mods.map((m, i) => ({'@type':'ListItem','position':i + 1,'item':{'@type':'Course','name':'Lean Manufacturing: ' + m.name,
    'description':'The ' + m.name + ' element of the Lean House, taught through ' + m.items.length + ' lectures, readings, 360° videos and lab activities from the Tiger Motors lean manufacturing lab at Auburn University.',
    'url':'https://tigermotorslean.com/modules#mod-' + m.k,'provider':ORG,'isAccessibleForFree':true,'inLanguage':'en',
    'hasCourseInstance':{'@type':'CourseInstance','courseMode':'online','courseWorkload':'PT1H'},'offers':{'@type':'Offer','price':0,'priceCurrency':'USD','category':'Free'}}}))});

// ---- past TAs
const TAS = load('past-tas-data.js').TM_PAST_TAS || [];
put('past-tas.html', '<div class="a-grid" id="aGrid">', TAS.map(t => '<article class="ta-c"><h3>' + esc(t.name) + '</h3>' + (t.years ? '<p class="yrs">' + esc(t.years) + '</p>' : '') + (t.now ? '<p class="now">' + esc(t.now) + '</p>' : '') + (t.story ? '<p>' + esc(t.story) + '</p>' : '') + '</article>').join(''));
ld('past-tas.html', 'ld-page', {'@context':'https://schema.org','@type':'CollectionPage','name':'Past Teaching Assistants of the Tiger Motors Lean Lab','url':'https://tigermotorslean.com/past-tas','isPartOf':{'@id':'https://tigermotorslean.com/#website'},
  'mainEntity':{'@type':'ItemList','itemListElement':TAS.map((t, i) => ({'@type':'ListItem','position':i + 1,'item':{'@type':'Person','name':t.name,'jobTitle':t.now || undefined,'alumniOf':{'@type':'CollegeOrUniversity','name':'Auburn University'},'sameAs':t.linkedin || undefined}}))}});

// ---- train article
ld('train.html', 'ld-article', {'@context':'https://schema.org','@type':'Article','headline':'The Business Case for Hands-On Lean Training','image':'https://tigermotorslean.com/train-photos/t2.jpg','url':'https://tigermotorslean.com/train','author':ORG,'publisher':ORG,'datePublished':'2026-12-01','about':['Lean manufacturing training','Learning factory','Auburn University']});
console.log('prerendered', mods.length, 'modules,', TAS.length, 'TAs');
