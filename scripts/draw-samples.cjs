// Draws the sample garments used until real photos are added.
// Run: node scripts/draw-samples.cjs   (needs Playwright's Chromium)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const out = path.join(__dirname, '..', 'public', 'samples');

const mix = (hex, to, k) => '#' + [1, 3, 5].map((i) => {
  const a = parseInt(hex.slice(i, i + 2), 16), b = parseInt(to.slice(i, i + 2), 16);
  return Math.round(a + (b - a) * k).toString(16).padStart(2, '0');
}).join('');

// Each garment: parts painted in order, folds (dark), lights, seams, stitches.
// Drawn for the left half where symmetrical; m() mirrors a path around x=500.
const m = (d) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${1000 - x},${y}`);
const both = (...ds) => ds.flatMap((d) => [d, m(d)]);

const topBody = (w, hem, o = {}) => `M${500 - w},${o.pit ?? 470} C${505 - w},620 ${492 - w},800 ${496 - w},${hem} Q500,${hem + 22} ${504 + w},${hem} C${508 + w},800 ${495 + w},620 ${500 + w},${o.pit ?? 470} L${500 + w - 10},330 Q640,262 600,246 Q500,300 400,246 Q360,262 ${510 - w},330 Z`;

const longSleeve = 'M292,329 C216,356 176,440 160,560 C146,680 128,800 118,905 Q150,934 206,926 C224,820 250,690 296,560 Z';
const shortSleeve = 'M292,329 C212,352 158,430 118,560 Q170,606 262,612 L300,480 Z';
const cuff = 'M116,900 Q108,950 112,985 Q152,1004 200,992 Q206,955 208,920 Q156,930 116,900 Z';
const topFolds = [...both('M282,478 C340,506 372,548 388,620', 'M284,500 C312,560 320,610 318,680'), 'M330,985 C350,900 336,830 352,760', 'M640,1000 C626,930 650,860 632,790', 'M560,1000 C552,950 566,910 556,870'];
const topLights = ['M356,985 C376,900 362,830 378,760', 'M664,1000 C650,930 674,860 656,790', ...both('M330,340 Q360,316 392,308')];
const sleeveFolds = both('M260,380 C210,520 200,640 170,860', 'M280,440 C240,520 236,560 210,640', 'M196,560 Q230,580 262,570', 'M172,700 Q204,722 238,706', 'M150,820 Q184,846 214,830');
const sleeveLights = both('M226,400 C184,520 172,660 146,860');

const G = {
  hoodie: (b) => ({
    parts: [
      ...both(longSleeve), topBody(222, 1000),
      ...both(cuff), 'M276,992 Q500,1016 724,992 L720,1052 Q500,1078 280,1052 Z',
      ...(b ? ['M352,300 C360,196 420,150 500,150 C580,150 640,196 648,300 C640,400 566,452 500,456 C434,452 360,400 352,300 Z']
        : ['M350,318 C330,190 420,128 500,128 C580,128 670,190 650,318 C630,392 560,440 500,470 C440,440 370,392 350,318 Z']),
    ],
    inner: b ? [] : ['M398,306 C392,214 440,176 500,176 C560,176 608,214 602,306 C590,356 548,398 500,424 C452,398 410,356 398,306 Z'],
    folds: [...topFolds, ...sleeveFolds, ...both('M372,250 C352,330 420,400 480,440'), ...(b ? ['M500,170 C494,260 504,360 500,440'] : [])],
    lights: [...topLights, ...sleeveLights, ...both('M384,220 C400,170 440,146 480,142')],
    seams: [...both('M116,900 Q156,934 208,922'), 'M276,992 Q500,1016 724,992',
      ...(b ? ['M352,300 C360,400 434,452 500,456 C566,452 640,400 648,300'] : ['M388,770 L350,900 L350,994 M612,770 L650,900 L650,994 M388,770 Q500,782 612,770'])],
    ribs: [['M276,992 Q500,1016 724,992 L720,1052 Q500,1078 280,1052 Z', 0], [cuff, 0], [m(cuff), 0]],
    cords: b ? [] : ['M452,398 C444,470 456,540 448,612', 'M548,398 C558,470 542,530 552,596'],
  }),
  crew: (b) => ({
    parts: [...both(longSleeve), topBody(222, 1000), ...both(cuff), 'M276,992 Q500,1016 724,992 L720,1052 Q500,1078 280,1052 Z',
      b ? 'M396,244 Q500,276 604,244 L600,268 Q500,300 400,268 Z' : 'M394,242 Q410,352 500,356 Q590,352 606,242 L580,234 Q566,318 500,320 Q434,318 420,234 Z'],
    inner: b ? [] : ['M420,234 Q434,318 500,320 Q566,318 580,234 Q500,262 420,234 Z'],
    folds: [...topFolds, ...sleeveFolds], lights: [...topLights, ...sleeveLights],
    seams: [...both('M116,900 Q156,934 208,922'), 'M276,992 Q500,1016 724,992',
      ...(b ? ['M400,268 Q500,300 600,268'] : ['M394,242 Q410,352 500,356 Q590,352 606,242', 'M462,356 L500,412 L538,356'])],
    ribs: [['M276,992 Q500,1016 724,992 L720,1052 Q500,1078 280,1052 Z', 0], [cuff, 0], [m(cuff), 0]],
  }),
  tee: (b) => ({
    parts: [...both(shortSleeve), topBody(226, 1030),
      b ? 'M396,244 Q500,276 604,244 L600,264 Q500,296 400,264 Z' : 'M396,242 Q412,344 500,348 Q588,344 604,242 L582,235 Q568,316 500,318 Q432,316 418,235 Z'],
    inner: b ? [] : ['M418,235 Q432,316 500,318 Q568,316 582,235 Q500,260 418,235 Z'],
    folds: [...topFolds, ...both('M250,370 C230,450 226,520 214,590', 'M286,440 C250,490 220,520 180,560')],
    lights: [...topLights, ...both('M224,390 C186,460 170,510 150,556')],
    seams: [...(b ? ['M400,264 Q500,296 600,264'] : ['M396,242 Q412,344 500,348 Q588,344 604,242'])],
    stitches: [...both('M124,548 Q176,592 264,598'), 'M272,1012 Q500,1034 728,1012'],
  }),
  shirt: (b) => ({
    parts: [...both(shortSleeve), topBody(230, 1030),
      ...(b ? ['M388,250 Q500,206 612,250 Q500,300 388,250 Z'] : both('M424,222 Q384,238 368,272 L396,388 L446,350 L498,424 L500,404 Q440,320 424,222 Z'))],
    inner: b ? [] : ['M424,222 Q440,330 500,410 Q560,330 576,222 Q500,250 424,222 Z'],
    folds: [...topFolds, ...both('M250,370 C230,450 226,520 214,590', 'M286,440 C250,490 220,520 180,560')],
    lights: [...topLights, ...both('M224,390 C186,460 170,510 150,556')],
    seams: [...(b ? ['M300,372 Q500,396 700,372', 'M488,388 L488,1036 M512,388 L512,1036'] : ['M500,410 L502,1040', 'M590,500 L692,496 L694,606 L642,626 L592,610 Z'])],
    stitches: [...both('M124,548 Q176,592 264,598'), 'M270,1016 Q500,1038 730,1016', ...(b ? [] : ['M522,430 L524,1036'])],
    buttons: b ? [] : [[511, 470], [511, 590], [512, 710], [512, 830], [513, 950]],
  }),
  jacket: (b) => ({
    parts: [...both(longSleeve), topBody(232, 930), ...both(cuff), 'M264,922 Q500,944 736,922 L728,986 Q500,1010 272,986 Z',
      b ? 'M388,252 Q396,196 420,190 Q500,212 580,190 Q604,196 612,252 Q500,292 388,252 Z' : 'M384,256 Q392,190 420,176 Q500,200 580,176 Q608,190 616,256 Q560,300 500,312 Q440,300 384,256 Z'],
    inner: b ? [] : ['M420,176 Q500,200 580,176 Q572,206 500,216 Q428,206 420,176 Z'],
    folds: [...topFolds, ...sleeveFolds], lights: [...topLights, ...sleeveLights],
    seams: [...both('M116,900 Q156,934 208,922'), 'M264,922 Q500,944 736,922',
      ...(b ? ['M284,420 Q500,446 716,420'] : [...both('M328,520 L446,512 L448,640 L330,650 Z', 'M326,520 L448,510 L448,556 L388,572 L326,564 Z')])],
    ribs: [['M264,922 Q500,944 736,922 L728,986 Q500,1010 272,986 Z', 0]],
    zip: b ? null : 'M500,204 L500,998',
    buttons: b ? [] : [[388, 554], [612, 554]],
  }),
  trousers: (b) => ({
    parts: ['M330,150 Q500,170 670,150 C690,300 712,420 716,560 C724,760 730,940 728,1106 Q650,1130 556,1112 C552,900 532,700 506,470 L494,470 C468,700 448,900 444,1112 Q350,1130 272,1106 C270,940 276,760 284,560 C288,420 310,300 330,150 Z',
      'M330,146 Q500,166 670,146 L677,204 Q500,224 323,204 Z'],
    folds: [...both('M500,460 C440,500 400,520 330,520', 'M494,440 C430,430 380,440 322,470', 'M340,600 C356,760 332,940 350,1100', 'M420,640 C410,800 424,960 404,1104', 'M448,560 C430,680 440,780 432,900', 'M300,1040 Q350,1066 436,1046')],
    lights: [...both('M376,260 C366,500 370,800 376,1090', 'M306,560 C298,760 300,940 300,1090')],
    seams: ['M323,204 Q500,224 677,204', ...(b ? ['M500,214 L500,470', ...both('M362,290 L462,296 L460,420 L412,440 L364,412 Z')] : ['M500,214 L500,470', 'M500,214 C540,300 536,380 502,420', ...both('M390,212 C382,280 356,320 312,334')])],
    stitches: ['M330,162 Q500,182 670,162', 'M325,192 Q500,212 675,192', ...both('M276,1088 Q352,1112 444,1094')],
    buttons: b ? [] : [[500, 188]], belt: true,
  }),
  shorts: (b) => ({
    parts: ['M318,300 Q500,322 682,300 C706,440 736,600 752,836 Q660,872 540,856 C536,760 524,690 506,620 L494,620 C476,690 464,760 460,856 Q340,872 248,836 C264,600 294,440 318,300 Z',
      'M318,296 Q500,318 682,296 L692,362 Q500,386 308,362 Z'],
    folds: [...both('M500,606 C440,630 380,640 300,620', 'M320,660 C330,740 312,800 320,850', 'M420,680 C410,760 420,800 408,858', 'M360,390 C370,450 352,520 362,580')],
    lights: [...both('M372,440 C356,600 352,720 356,850', 'M284,620 C272,720 270,780 270,832')],
    seams: ['M308,362 Q500,386 692,362', 'M500,376 L500,620', ...(b ? [m('M360,460 L462,466 L460,590 L362,582 Z')] : both('M372,372 C362,450 336,500 288,516'))],
    stitches: [...both('M252,816 Q340,850 460,836')],
    ribs: [['M318,296 Q500,318 682,296 L692,362 Q500,386 308,362 Z', 0]],
    cords: b ? [] : ['M476,346 C460,420 474,470 458,524', 'M524,346 C538,410 526,460 542,508'],
  }),
  cap: (b) => ({
    parts: b
      ? ['M262,690 C250,470 350,340 500,336 C650,340 750,470 738,690 Q640,722 600,716 Q596,610 500,606 Q404,610 400,716 Q360,722 262,690 Z', 'M392,716 Q500,742 608,716 L608,756 Q500,784 392,756 Z']
      : ['M264,650 C252,450 350,330 500,326 C650,330 748,450 736,650 Q500,584 264,650 Z', 'M264,646 Q500,576 736,646 C762,700 768,758 742,800 Q500,712 258,800 C232,758 238,700 264,646 Z'],
    inner: b ? ['M400,716 Q404,610 500,606 Q596,610 600,716 Q500,742 400,716 Z'] : [],
    folds: b ? ['M330,500 C320,580 322,640 330,700', 'M670,500 C680,580 678,640 670,700'] : both('M300,470 C284,540 284,600 292,640', 'M230,720 C290,680 380,660 460,656'),
    lights: b ? ['M420,380 C400,450 396,520 398,590'] : ['M430,370 C404,440 398,520 404,590', 'M260,730 Q500,650 740,730'],
    seams: b ? ['M500,336 L500,606', ...both('M500,336 C420,400 372,520 364,706')] : ['M500,326 L500,588', ...both('M500,326 C420,390 366,490 356,618'), 'M264,646 Q500,576 736,646'],
    stitches: b ? ['M400,726 Q500,752 600,726', 'M396,748 Q500,774 604,748'] : ['M254,682 Q500,606 746,682', 'M248,716 Q500,636 752,716', 'M248,752 Q500,668 752,752'],
    buttons: [[500, 330, 15]], holes: b ? [] : [[404, 440], [596, 440]],
  }),
};

function svg(kind, hex, back, ground) {
  const g = G[kind](back);
  const lum = [1, 3, 5].reduce((s, i) => s + parseInt(hex.slice(i, i + 2), 16), 0) / 765;
  const dark = mix(hex, '#05060c', lum > 0.6 ? 0.42 : 0.72), light = mix(hex, '#ffffff', lum > 0.6 ? 0.75 : 0.42);
  const seam = mix(hex, '#05060c', lum > 0.6 ? 0.42 : 0.62), stitch = mix(hex, lum > 0.4 ? '#05060c' : '#ffffff', 0.3);
  const p = (d, a) => `<path d="${d}" ${a}/>`;
  const sil = g.parts.map((d) => p(d, '')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1250" width="1200" height="1500">
<defs>
<clipPath id="c">${sil}</clipPath>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="mid" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="drop" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="26"/></filter>
<filter id="weave" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55 .8" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1.6 0 -.62"/></filter>
<linearGradient id="fall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
<pattern id="rib" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="3.5" height="9" fill="${dark}" opacity=".55"/><rect x="5" width="2" height="9" fill="${light}" opacity=".3"/></pattern>
</defs>
${ground ? `<rect width="1000" height="1250" fill="${ground}"/><g filter="url(#drop)" opacity=".3" transform="translate(16 26)" fill="#1b1d2b">${sil}</g>` : ''}
<g>
${g.parts.map((d) => p(d, `fill="${hex}" stroke="${seam}" stroke-width="2.2" stroke-linejoin="round"`)).join('')}
<g clip-path="url(#c)">
<g filter="url(#soft)" fill="none" stroke="${dark}" stroke-width="11" stroke-linecap="round" opacity=".42">${g.folds.map((d) => p(d, '')).join('')}</g>
<g filter="url(#soft)" fill="none" stroke="${light}" stroke-width="16" stroke-linecap="round" opacity=".2">${g.lights.map((d) => p(d, '')).join('')}</g>
<g filter="url(#mid)" fill="none" stroke="${dark}" stroke-width="12" opacity=".55">${sil}</g>
<rect width="1000" height="1250" fill="url(#fall)"/>
${(g.ribs || []).map(([d]) => p(d, 'fill="url(#rib)"')).join('')}
${(g.inner || []).map((d) => p(d, `fill="${mix(hex, '#05060c', 0.55)}"`) + p(d, `fill="none" stroke="#000" stroke-width="22" opacity=".35" filter="url(#mid)"`)).join('')}
${(g.seams || []).map((d) => p(d, `fill="none" stroke="${light}" stroke-width="3" opacity=".35" transform="translate(1.5 3)"`) + p(d, `fill="none" stroke="${seam}" stroke-width="3" stroke-linejoin="round"`)).join('')}
${(g.stitches || []).map((d) => p(d, `fill="none" stroke="${stitch}" stroke-width="2" stroke-dasharray="7 4"`)).join('')}
${g.belt ? [350, 430, 570, 650].map((x) => `<rect x="${x - 7}" y="148" width="14" height="66" rx="3" fill="${hex}" stroke="${seam}" stroke-width="2"/>`).join('') : ''}
${g.zip ? p(g.zip, `stroke="${dark}" stroke-width="16" fill="none"`) + p(g.zip, 'stroke="#b9b6ae" stroke-width="8" stroke-dasharray="3.5 3" fill="none"') + '<rect x="494" y="226" width="12" height="40" rx="5" fill="#c9c6be" stroke="#55534e"/>' : ''}
<rect width="1000" height="1250" filter="url(#weave)" opacity=".2"/>
</g>
${(g.cords || []).map((d) => p(d, `fill="none" stroke="#000" stroke-width="10" opacity=".3" transform="translate(5 5)" filter="url(#mid)"`) + p(d, `fill="none" stroke="${mix(hex, '#ffffff', 0.55)}" stroke-width="8" stroke-linecap="round"`)).join('')}
${(g.buttons || []).map(([x, y, r = 8]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${mix(hex, lum > 0.4 ? '#05060c' : '#ffffff', 0.28)}" stroke="${dark}" stroke-width="1.6"/>`).join('')}
${(g.holes || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${dark}" stroke="${stitch}" stroke-width="3"/>`).join('')}
</g></svg>`;
}

const KIND = { hoodie: 'hoodie', tee: 'tee', jacket: 'jacket', trousers: 'trousers', shirt: 'shirt', shorts: 'shorts', crew: 'crew', cap: 'cap' };
(async () => {
  const seed = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'seed.sql'), 'utf8');
  const items = [...seed.matchAll(/^ {2}\('([a-z0-9-]+)','[^']*','[^']*','[^']*','(#[0-9a-f]{6})'/gm)].map((x) => [x[1], x[2]]);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 1500 } });
  fs.mkdirSync(out, { recursive: true });
  const only = process.argv[2];
  for (const [slug, hex] of items) {
    if (only && !slug.includes(only)) continue;
    const kind = KIND[slug.split('-').pop()];
    for (const back of [false, true]) {
      await page.setContent(`<style>body{margin:0}svg{display:block}</style>${svg(kind, hex, back, '#dcdcda')}`);
      await page.screenshot({ path: path.join(out, `${slug}${back ? '-back' : ''}.jpg`), type: 'jpeg', quality: 84 });
    }
  }
  if (!only) {
    // The home page picks the one that stands out against the current sky.
    const sharp = require('sharp');
    for (const [name, hex] of [['hero-indigo', '#2b3a67'], ['hero-chalk', '#e4e1d8']]) {
      await page.setContent(`<style>body{margin:0;background:transparent}svg{display:block}</style>${svg('hoodie', hex, false, null)}`);
      const png = await page.screenshot({ omitBackground: true });
      await sharp(png).extract({ left: 110, top: 130, width: 980, height: 1170 }).webp({ quality: 82 }).toFile(path.join(out, `${name}.webp`));
    }
  }
  await browser.close();
})();
