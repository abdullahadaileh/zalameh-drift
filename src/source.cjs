const fs=require('fs'),zip=require('fflate')
const out='outputs/'
let files={}
for(let f of 'README.md Credits.md imports.js amman.js inspect.cjs multitouch.cjs roam.js engine.js engines.bin bank.cjs listen.cjs audioqa.cjs newcars.mjs roamtest.cjs walk.cjs auto3.bin mini3.bin sprite3.webp auto4.bin mini4.bin sprite4.webp auto5.bin mini5.bin sprite5.webp auto6.bin mini6.bin sprite6.webp package.json package-lock.json main.js motion.js jump.js physics.cjs speedtest.cjs stages.js terrain.js hazards.js karak.js seal.json checkWheels.cjs world.js studio.js vehicle.js lite.js ui.html bundle.cjs sprites.cjs qa.cjs test5.cjs verify.cjs source.cjs arches.js bake.mjs read.mjs export.py Sephia_Game.glb auto0.bin auto1.bin auto2.bin sprite0.webp sprite1.webp sprite2.webp'.split(' '))files[f]=fs.readFileSync(f)
for(let f of ['profile.cjs','compact.cjs','pack.mjs','mini0.bin','mini1.bin','mini2.bin'])files[f]=fs.readFileSync(f)
for(let i=7;i<12;i++)for(let f of ['auto'+i+'.bin','mini'+i+'.bin','sprite'+i+'.webp'])files[f]=fs.readFileSync(f)
let b=zip.zipSync(files,{level:5});fs.writeFileSync(out+'Zalameh-Source-v12.zip',b)
console.log('Source bytes',b.length)
const game=zip.unzipSync(fs.readFileSync(out+'Zalameh-Drift-WebLens-v12.zip'))
for(let f in game)if(!fs.readFileSync('dist/'+f).equals(game[f]))throw Error(f)
console.log('Zip verified',Object.keys(game))

