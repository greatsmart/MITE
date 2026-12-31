// Prints for the moon tee, drawn at 60 px per cm of real cloth.
const { chromium } = require('playwright'); const fs=require('fs');
const f=fs.readFileSync(__dirname+'/node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2').toString('base64');
const it=fs.readFileSync(__dirname+'/node_modules/@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-opsz-italic.woff2').toString('base64');
const logo=fs.readFileSync(__dirname+'/logo.jpg').toString('base64');
const mark=c=>`<path fill="${c}" d="M480 296H776V332H480ZM628.5 342L653 411V544L765 426L775 918L727 926L717 528L654.5 603V840L631 925L607 840V603L543 528V640C543 735 452 806 350 821C440 779 493 725 493 640L492 427L606 543V411Z"/>`;
const font=`@font-face{font-family:M;src:url(data:font/woff2;base64,${f});font-weight:200 900;font-stretch:75% 125%}@font-face{font-family:I;font-style:italic;src:url(data:font/woff2;base64,${it});font-weight:400 900}*{margin:0}`;
(async()=>{const b=await chromium.launch();
 // front panel: 34 x 60.5 cm (y from -1 to 59.5)
 let p=await b.newPage({viewport:{width:2040,height:3630}});
 const L=['The moon','waits for','its time','to shine','we should','do same','as humans'];
 await p.setContent(`<style>${font}body{background:#d9c6a3;position:relative;font-family:M;color:#0d0c0c}
 /* Bodoni italic, a typeface from Parma, Italy. The block is about 14 cm wide and 17 cm tall. */
 .q{position:absolute;left:0;width:2040px;top:985px;text-align:center;font:italic 640 172px/160px I;font-variation-settings:'opsz' 18;letter-spacing:.002em}
 .b{position:absolute;left:750px;top:330px;width:540px;height:540px;border-radius:50%;overflow:hidden;filter:none}</style>
 <svg class=b viewBox="0 0 1254 1254" id=bd><image href="data:image/jpeg;base64,${logo}" width=1254 height=1254 /></svg><div class=q>${L.map(l=>`<div>${l}</div>`).join('')}</div>`);
 // The stitches of the panel, where 2-finish.py puts them. Seen from far away the page shows these and hides the 3D ones, which would flicker.
 const X=x=>(x+17)*60,Y=y=>(59.5-y)*60,D=[];
 for(const o of [.28,.62]){for(let y=.2;y<59.5-o-.35;y+=.34)for(const s of [-1,1])D.push([s*(17-o),y,s*(17-o),y+.25]);for(let x=-17+o+.1;x<17-o-.35;x+=.34)D.push([x,59.5-o,x+.25,59.5-o])}
 for(const h of [1.7,2.05])for(let x=-30.8;x<17;x+=.34)if(x>-17)D.push([x,h,x+.25,h]);
 await p.evaluate(d=>document.body.insertAdjacentHTML('beforeend',`<svg width=2040 height=3630 style="position:absolute;left:0;top:0"><path d="${d}" stroke="#141316" stroke-width="8" stroke-linecap="round" fill="none"/></svg>`),D.map(([a,b,c,e])=>`M${X(a)} ${Y(b)}L${X(c)} ${Y(e)}`).join(''));
 await p.evaluate(()=>document.fonts.ready);
 console.log(await p.evaluate(()=>[...document.querySelectorAll('.q div')].map(d=>{const r=document.createRange();r.selectNodeContents(d);return Math.round(r.getBoundingClientRect().width/6)/10})));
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
