// Prints for the moon tee, drawn at 60 px per cm of real cloth.
const { chromium } = require('playwright'); const fs=require('fs');
const f=fs.readFileSync(__dirname+'/node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2').toString('base64');
const logo=fs.readFileSync(__dirname+'/logo.jpg').toString('base64');
const mark=c=>`<path fill="${c}" d="M480 296H776V332H480ZM628.5 342L653 411V544L765 426L775 918L727 926L717 528L654.5 603V840L631 925L607 840V603L543 528V640C543 735 452 806 350 821C440 779 493 725 493 640L492 427L606 543V411Z"/>`;
const font=`@font-face{font-family:M;src:url(data:font/woff2;base64,${f});font-weight:200 900;font-stretch:75% 125%}*{margin:0}`;
(async()=>{const b=await chromium.launch();
 // front panel: 34 x 60.5 cm (y from -1 to 59.5)
 let p=await b.newPage({viewport:{width:2040,height:3630}});
 const L=['The moon','waits for','its time','to shine','we should','do same','as humans'];
 await p.setContent(`<style>${font}body{background:#d9c6a3;position:relative;font-family:M;color:#0d0c0c}
 .q{position:absolute;left:330px;width:1380px;top:985px}.q div{white-space:nowrap;font-weight:850;font-size:268px;line-height:262px;height:262px;letter-spacing:-.035em;width:max-content;transform-origin:0 50%}
 .b{position:absolute;left:750px;top:330px;width:540px;height:540px;border-radius:50%;overflow:hidden;filter:none}</style>
 <svg class=b viewBox="0 0 1254 1254" id=bd><image href="data:image/jpeg;base64,${logo}" width=1254 height=1254 /></svg><div class=q>${L.map(l=>`<div>${l}</div>`).join('')}</div>`);
 await p.evaluate(async()=>{await document.fonts.ready;for(const d of document.querySelectorAll('.q div')){d.style.fontStretch='118%';for(let i=0;i<6;i++){const z=parseFloat(getComputedStyle(d).fontSize),r=document.createRange();r.selectNodeContents(d);d.style.fontSize=z*1380/(r.getBoundingClientRect().width+.035*z)+'px'}const z=parseFloat(d.style.fontSize);d.style.height=d.style.lineHeight=z*.93+'px';d.title=z.toFixed(0)}});
 console.log(await p.evaluate(()=>[...document.querySelectorAll('.q div')].map(d=>d.title)));
 await p.screenshot({path:'panel.png'});
 // back patch 14 x 14 cm
 p=await b.newPage({viewport:{width:840,height:840}});
 await p.setContent(`<style>*{margin:0}body{background:#1c1c1f}</style><svg width=840 height=840 viewBox="0 0 840 840"><g transform="translate(420 420) scale(.52) translate(-563 -611)">${mark('#d9c6a3')}</g></svg>`);
 await p.screenshot({path:'patch.png'});
 // inside collar print, transparent
 p=await b.newPage({viewport:{width:1040,height:170}});
 await p.setContent(`<style>${font}body{font-family:M;color:#d9c6a3;display:grid;place-items:center;height:170px}div{font-weight:850;font-stretch:125%;font-size:112px;letter-spacing:-.02em;white-space:nowrap}</style><div>Mite Originals</div>`);
 await p.evaluate(()=>document.fonts.ready); await p.screenshot({path:'neck.png',omitBackground:true});
 await b.close()})();
