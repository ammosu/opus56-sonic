import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']});
const p=await b.newPage();console.log(await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)}));await b.close();
