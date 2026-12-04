"""Trim a local Chrome trace and report samples inside the moving city's frame phases."""
import argparse
from collections import Counter, defaultdict
from functools import lru_cache
import gzip
import json
from pathlib import Path
from statistics import median
from urllib.parse import urlsplit


def top(counter, limit):
    return sorted(counter.items(), key=lambda item: (-item[1], item[0]))[:limit]


def intervals(events):
    opened = {}
    markers = defaultdict(list)
    for event in sorted(events, key=lambda e: e["ts"]):
        name = event["name"]
        if not name.startswith("city:"):
            continue
        key = (name, str(event.get("id2", event.get("id"))))
        if event["ph"] == "b":
            opened[key] = event["ts"]
        elif event["ph"] == "e":
            markers[name[5:]].append((opened.pop(key), event["ts"]))
    if opened or not markers["frame"]:
        raise ValueError("Incomplete frame markers in trace")
    return markers


def cpu_samples(events, marker):
    # Profile chunks are emitted on the V8 sampling thread. The profile header
    # identifies the profiled thread, and its id joins both streams.
    profile, = (e for e in events if e["name"] == "Profile" and (e["pid"],e["tid"]) == (marker["pid"],marker["tid"]))
    now = profile["args"]["data"]["startTime"]
    nodes = {}
    samples = []
    for event in sorted((e for e in events if e["name"] == "ProfileChunk" and (e["pid"],e["id"]) == (profile["pid"],profile["id"])), key=lambda e: e["ts"]):
        chunk = event["args"]["data"]
        profile_data = chunk["cpuProfile"]
        nodes.update({n["id"]: n for n in profile_data.get("nodes", [])})
        for identifier, elapsed in zip(profile_data.get("samples", []), chunk.get("timeDeltas", []), strict=True):
            now += elapsed
            samples.append((now, identifier))

    @lru_cache(maxsize=None)
    def stack(identifier):
        node = nodes[identifier]
        frame = node["callFrame"]
        filename = urlsplit(frame.get("url", "")).path.rsplit("/", 1)[-1]
        name = frame["functionName"] or "(anonymous)"
        parent = stack(node["parent"]) if node.get("parent") else ()
        return (f"{name} @ {filename}" if filename else name,) + parent

    @lru_cache(maxsize=None)
    def locations(identifier):
        node = nodes[identifier]
        f = node["callFrame"]
        filename = urlsplit(f.get("url", "")).path.rsplit("/", 1)[-1]
        loc = f'{f["functionName"] or "(anonymous)"} @ {filename}:{f.get("lineNumber",-1)+1}:{f.get("columnNumber",-1)+1}'
        parent = locations(node["parent"]) if node.get("parent") else ()
        return (loc,) + parent

    if not samples:
        raise ValueError("No V8 CPU samples for application renderer")
    return samples, stack, locations


def timeline(events):
    # Keep viewer-compatible browser timeline data and samples; strip arbitrary event
    # arguments (URLs, script bodies, GPU command contents, filenames and frame IDs).
    names = {
        "RunTask", "FireAnimationFrame", "ProxyMain::BeginMainFrame", "CompositeLayers",
        "FunctionCall", "TimerFire", "Layout", "Paint", "UpdateLayoutTree", "Commit",
        "GPUTask", "GLES2::GetUniformLocation", "GLES2::GetAttribLocation", "MajorGC",
        "MinorGC", "V8.GCIncrementalMarking", "V8.GCIncrementalMarkingStart",
        "CommandBufferHelper::Finish", "CommandBufferProxyImpl::WaitForGetOffset",
        "ImplementationBase::WaitForCmd", "PipelineReporter", "Display::DrawAndSwap",
    }
    out = []
    for event in events:
        name, phase = event["name"], event["ph"]
        args = {}
        if name in ("thread_name", "process_name"):
            args["name"] = event["args"]["name"]
        elif name == "Profile" or name == "ProfileChunk":
            data = event["args"]["data"]
            if name == "Profile":
                args["data"] = {"startTime": data["startTime"]}
            else:
                cpu = data["cpuProfile"]
                clean_cpu = {"samples": cpu.get("samples", [])}
                nodes = []
                for n in cpu.get("nodes", []):
                    f = n["callFrame"]
                    frame = {k: f[k] for k in ("functionName", "codeType", "lineNumber", "columnNumber", "scriptId") if k in f}
                    url = urlsplit(f.get("url", ""))
                    if url.hostname == "127.0.0.1":
                        frame["url"] = url.path
                    node = {"id": n["id"], "callFrame": frame}
                    if "parent" in n:
                        node["parent"] = n["parent"]
                    nodes.append(node)
                clean_cpu["nodes"] = nodes
                args["data"] = {"cpuProfile": clean_cpu, "timeDeltas": data.get("timeDeltas", [])}
        elif name in ("MajorGC", "MinorGC"):
            args = {k: v for k, v in event["args"].items() if k in ("usedHeapSizeBefore", "usedHeapSizeAfter")}
        elif not (name.startswith("city:") or name in names):
            continue
        record = {k: event[k] for k in ("name", "cat", "ph", "pid", "tid", "ts", "dur", "tdur", "id", "id2") if k in event}
        out.append({**record, "args": args})
    return out


def describe(raw, output):
    markers = intervals(raw)
    marker = next(e for e in raw if e["name"] == "city:frame")
    target = [e for e in raw if (e["pid"], e["tid"]) == (marker["pid"], marker["tid"])]
    samples, stack, locations = cpu_samples(raw, marker)
    frames = markers["frame"]
    summary = {}
    for key, spans in markers.items():
        durations = sorted((end-start)/1000 for start, end in spans)
        summary[key] = {"count": len(spans), "meanMs": round(sum(durations)/len(spans), 2),
                        "medianMs": round(median(durations), 2), "maxMs": round(max(durations), 2)}

    def profile_phase(span):
        start, end = span
        hits = Counter(ident for ts, ident in samples if start <= ts < end)
        stacks = Counter()
        sites = Counter()
        for ident, count in hits.items():
            stacks[stack(ident)] += count
            sites.update({location: count for location in set(locations(ident))})
        incoming = Counter()
        for path, count in stacks.items():
            incoming.update({name: count for name in set(path)})
        frame = next(i for i, (left, right) in enumerate(frames) if left <= start and end <= right)
        gc = defaultdict(float)
        for event in target:
            if event["name"] in ("MinorGC", "MajorGC", "V8.GCIncrementalMarking", "V8.GCIncrementalMarkingStart"):
                t = event["ts"]
                gc[event["name"]] += max(0, min(end, t+event.get("dur", 0))-max(start, t))/1000
        return {"frameIndex": frame, "phaseMs": round((end-start)/1000, 2), "samples": sum(stacks.values()),
                "inclusiveSamples": dict(top(incoming,45)),
                "inclusiveSamplesBySourceLocation": dict(top(sites,32)),
                "topSampleStacksLeafFirst": [{"count": count, "stack": path} for path, count in top(stacks,4)],
                "gcMainThreadMs": {k: round(v, 2) for k, v in gc.items()}}

    profile = {phase: profile_phase(max(spans, key=lambda s: s[1]-s[0])) for phase, spans in markers.items() if spans}
    # Pool middle-half frames to see steady work independently of isolated hitches.
    ordered = sorted(range(len(frames)), key=lambda i: frames[i][1]-frames[i][0])
    trim = len(ordered)//4
    typical = sorted(ordered[trim:len(ordered)-trim])
    middle = {}
    for key in ("simulation", "actors", "mainDraw"):
        leaves, inclusive = Counter(), Counter()
        for i in typical:
            left, right = frames[i]
            for begin, end in markers[key]:
                if not left <= begin <= end <= right:
                    continue
                hits = Counter(ident for ts, ident in samples if begin <= ts < end)
                for ident, count in hits.items():
                    path = stack(ident)
                    leaves[path[0]] += count
                    inclusive.update({name: count for name in set(path)})
        middle[key] = {"samples": sum(leaves.values()), "selfSamples":dict(top(leaves,18)),
                       "inclusiveSamples":dict(top(inclusive,35))}
    seq = []
    for i, (start, end) in enumerate(frames):
        seq.append({"frameIndex":i, "startMs":round((start-frames[0][0])/1000, 2),
                    "stagesMs": {k: round(sum(b-a for a,b in spans if start<=a and b<=end)/1000, 2)
                                 for k,spans in markers.items()}})
    gcs = [e["args"] for e in target if e["name"] == "MajorGC" and frames[0][0] <= e["ts"] <= frames[-1][1]]
    data = {"method": "Warm 1004-city Chrome trace, main callback wall durations. Stages are nested. Inclusive CPU sample counts are not additive or wall milliseconds. Frame indices start at zero. GC event types may nest.",
            "stages":summary, "worstByStage":profile, "frames":seq,
            "middleHalfFrames":{"frameIndices":typical,"phaseProfiles":middle},
            "majorGcHeapBytes":[{k:e[k] for k in ("usedHeapSizeBefore","usedHeapSizeAfter") if k in e} for e in gcs]}
    (output / "chrome-stages.json").write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n")
    with gzip.open(output / "chrome-trace.json.gz", "wt", encoding="utf-8") as file:
        json.dump({"traceEvents": timeline(raw)}, file, separators=(",", ":"), ensure_ascii=False)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with gzip.open(args.input, "rt", encoding="utf-8") as file:
        describe(json.load(file)["traceEvents"], args.output)
