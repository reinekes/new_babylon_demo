"""Profile the moving year-202 city using the archived 1004-resident WebGL fixture."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "roadmap/evidence/2026-12-04/performance/porter-assignments/webgl-benchmark.zip"


def change(source, before, after):
    if source.count(before) != 1:
        raise ValueError(f"Trace hook expected once: {before}")
    return source.replace(before, after)


def run(output):
    output.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ, NB_TRACE_OUTPUT=str(output), NB_TRACE_SCRIPTS=str(ROOT / "scripts"))
    with tempfile.TemporaryDirectory(prefix="nb-profile-") as directory:
        work = Path(directory)
        with zipfile.ZipFile(ARCHIVE) as archive:
            for name in ("run.mjs", "server.py", "prepare.py"):
                (work / name).write_bytes(archive.read(name))
        subprocess.run([sys.executable, work / "prepare.py"], cwd=ROOT, check=True)
        server = (work / "server.py").read_text()
        server = change(server, "   if name=='game3d/buildings.js':", """    data=data.replace(b'function frame(now){', b'function frame(now){const traceFrameStart=performance.now();')
    data=data.replace(b' requestAnimationFrame(frame);', b' if(window.traceCityActive)performance.measure("city:frame",{start:traceFrameStart,end:performance.now()});requestAnimationFrame(frame);')
    data=data.replace(b'p.ms+=performance.now()-t;p.calls++;', b'const end=performance.now();if(window.traceCityActive)performance.measure("city:simulation",{start:t,end});p.ms+=end-t;p.calls++;')
   if name=='game3d/buildings.js':""")
        if env.get("NB_ANCHOR_PROBE"):
            server = change(server, "const traceFrameStart=performance.now();",
                            "const traceFrameStart=performance.now();if(window.traceCityActive)window.cityAnchorFrame=(window.cityAnchorFrame??-1)+1;")
            seek = "const p=ambientAnchor(state,a.species,a.index,actors.filter(other=>other!==a&&other.anchor&&other.enabled).map(other=>other.anchor))"
            measured_seek = (
                "const occupied=actors.filter(other=>other!==a&&other.anchor&&other.enabled).map(other=>other.anchor),"
                "stamp=window.traceCityActive?performance.now():0,p=ambientAnchor(state,a.species,a.index,occupied);"
                "if(stamp)window.cityAnchorSampler.observe(a,state,occupied,p,performance.now()-stamp)"
            )
            server = change(server, "   if name=='game3d/buildings.js':",
                            "   if name=='game3d/ambient-fauna.js':\n"
                            + f"    assert data.count({seek.encode()!r})==1\n"
                            + f"    data=data.replace({seek.encode()!r},{measured_seek.encode()!r})\n"
                            + "   if name=='game3d/buildings.js':")
        (work / "server.py").write_text(server)

        runner = (work / "run.mjs").read_text()
        runner = """import {EventEmitter} from 'node:events';
import {pathToFileURL} from 'node:url';
const scripts = process.env.NB_TRACE_SCRIPTS;
const {startCityTrace,stopCityTrace} = await import(pathToFileURL(scripts+'/city-playback-trace.mjs'));
const traceEvents = new EventEmitter();
""" + runner
        runner = change(runner, "if(p.method==='Runtime.exceptionThrown')",
                        "if(p.method)traceEvents.emit(p.method,p.params);if(p.method==='Runtime.exceptionThrown')")
        lo = runner.index(" console.log('Sampling'")
        hi = runner.index("\n }\n}finally", lo)
        runner = runner[:lo] + """
 const client={send:cmd,once:traceEvents.once.bind(traceEvents)};
 if(process.env.NB_ANCHOR_PROBE) {
   await evaluate(await fs.readFile(scripts+'/profile-city-anchors.js','utf8'));
   await evaluate('window.cityAnchorSampler=createCityAnchorSampler()');
 }
 if(process.env.NB_EFFECT_PROBE) await evaluate(await fs.readFile(scripts+'/benchmark-scene-effects.js','utf8'));
 await evaluate(await fs.readFile(scripts+'/benchmark-scene-churn.js','utf8'));
 await evaluate(await fs.readFile(scripts+'/profile-city-probe.js','utf8'));
 await evaluate('cityTraceWarmup()');
 await startCityTrace(client);
 const sample=await evaluate('cityTraceSample()');
 const output=process.env.NB_TRACE_OUTPUT;
 await stopCityTrace(client, output+'/chrome-private.json.gz');
 await fs.writeFile(output+'/scene-churn.json',JSON.stringify(sample.churn));
 delete sample.churn;
 const windowData={...sample,errors};
 await fs.writeFile(output+'/window.json',JSON.stringify(windowData,null,2));
 if(process.env.NB_ANCHOR_PROBE) {
   const anchors=await evaluate('cityAnchorSampler.finish()');
   await fs.writeFile(output+'/ambient-anchor.json',JSON.stringify({...anchors,window:windowData},null,2)+'\\n');
 }
 if(errors.length) throw Error('Chrome reported errors: '+JSON.stringify(errors));
 console.log('Recorded',sample.frames,'frames in',sample.wallSeconds,'seconds');
""" + runner[hi:]
        (work / "run.mjs").write_text(runner)
        server_process = subprocess.Popen([sys.executable, work / "server.py"], cwd=ROOT)
        try:
            subprocess.run(["node", work / "run.mjs", "trace", "candidate"], cwd=ROOT,
                           env={**env, "NB_BENCH_DIR":directory}, check=True, timeout=360)
        finally:
            server_process.terminate()
            server_process.wait()


if __name__ == "__main__":
    run(Path(sys.argv[1]).resolve())
