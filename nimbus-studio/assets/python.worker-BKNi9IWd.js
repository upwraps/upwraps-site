const e=`https://cdn.jsdelivr.net/pyodide/v0.29.5/full/`,t=`/home/pyodide/project`;let n=null;const r=e=>self.postMessage(e);async function i(){if(n)return n;r({type:`status`,text:`Downloading Python (first run only)…`});let{loadPyodide:t}=await import(
/* @vite-ignore */
e+`pyodide.mjs`);return n=await t({indexURL:e}),n.setStdout({batched:e=>r({type:`out`,level:`log`,text:e})}),n.setStderr({batched:e=>r({type:`out`,level:`error`,text:e})}),n.setStdin({error:!0}),n}function a(e,n){let r=e.FS,i=e=>{if(r.analyzePath(e).exists)for(let t of r.readdir(e)){if(t===`.`||t===`..`)continue;let n=`${e}/${t}`;r.isDir(r.stat(n).mode)?(i(n),r.rmdir(n)):r.unlink(n)}};i(t),r.mkdirTree(t);for(let[e,i]of Object.entries(n)){let n=`${t}/${e}`;r.mkdirTree(n.slice(0,n.lastIndexOf(`/`))),r.writeFile(n,i)}}self.onmessage=async e=>{let{type:n,files:o,entry:s}=e.data;if(n!==`run`)return;let c=performance.now();try{let e=await i();a(e,o),o[s],r({type:`status`,text:`Installing imported packages…`});try{await e.loadPackagesFromImports(Object.entries(o).filter(([e])=>e.endsWith(`.py`)).map(([,e])=>e).join(`
`),{messageCallback:e=>/Loading|Loaded/.test(e)&&r({type:`out`,level:`system`,text:e})})}catch(e){r({type:`out`,level:`warn`,text:`Some imports could not be installed: ${e}`})}r({type:`status`,text:`Running ${s}…`}),e.globals.set(`__nimbus_entry`,`${t}/${s}`),e.globals.set(`__nimbus_root`,t);let n=await e.runPythonAsync(`
import os, sys, runpy, traceback
os.chdir(__nimbus_root)
if __nimbus_root not in sys.path: sys.path.insert(0, __nimbus_root)
for _name, _mod in list(sys.modules.items()):
    if (getattr(_mod, '__file__', None) or '').startswith(__nimbus_root):
        del sys.modules[_name]
sys.argv = [__nimbus_entry]
__nimbus_error = None
try:
    runpy.run_path(__nimbus_entry, run_name='__main__')
except SystemExit as _e:
    if _e.code not in (None, 0):
        __nimbus_error = f"Process exited with code {_e.code}"
except BaseException as _e:
    _frames = [f for f in traceback.extract_tb(_e.__traceback__) if f.filename.startswith(__nimbus_root)]
    _text = ''.join((['Traceback (most recent call last):\\n'] if _frames else []) + traceback.format_list(_frames) + traceback.format_exception_only(type(_e), _e))
    __nimbus_error = _text.replace(__nimbus_root + '/', '').rstrip()
finally:
    sys.stdout.flush(); sys.stderr.flush()
__nimbus_error
`);if(n){r({type:`out`,level:`error`,text:String(n)}),r({type:`done`,ok:!1,ms:Math.round(performance.now()-c)});return}r({type:`done`,ok:!0,ms:Math.round(performance.now()-c)})}catch(e){let t=String(e?.message??e).split(`
`).filter(e=>!/_pyodide|pyodide\/|File "<exec>"|runpy\.py/.test(e)).join(`
`);r({type:`out`,level:`error`,text:t.replace(/\/home\/pyodide\/project\//g,``)}),r({type:`done`,ok:!1,ms:Math.round(performance.now()-c)})}};