// Source transforms for pinned Babylon 9.31.0. Fail on upstream changes.
function replace(source,pattern,replacement){
 const result=source.replace(pattern,replacement);
 if(result===source)throw Error('Babylon source changed: '+pattern);
 return result;
}

export function optimizeClone(source){
 return replace(source,/const props = \[\];[\s\S]*?return props;/,`const props = new Set();
    do {
        for (const prop of Object.getOwnPropertyNames(obj)) props.add(prop);
    } while ((obj = Object.getPrototypeOf(obj)));
    return Array.from(props);`);
}

export function optimizeShaders(source){
 // Cache only preprocessing. Defines, material compilation, attributes and
 // program linking still run through Babylon for every actual variant.
 source=replace(source,'export function ProcessIncludes(sourceCode, options, callback) {',`
const expansions = new Map(), scanned = new Map();
function remember(cache,key,value) {
    if (cache.size >= 16) cache.delete(cache.keys().next().value);
    cache.set(key,value);
}
export function ProcessIncludes(sourceCode, options, callback) {
    const cached = expansions.get(sourceCode);
    if (cached && cached.ubo === options.supportsUniformBuffers &&
        cached.files.every(([key,text]) => options.includesShadersStore[key] === text) &&
        cached.indices.every(([key,n]) => options.indexParameters?.[key] === n)) {
        callback(cached.text);
        return;
    }
    const files = new Map(), indices = new Map();
    expand(sourceCode,options,text => {
        remember(expansions,sourceCode,{text,files:[...files],indices:[...indices],ubo:options.supportsUniformBuffers});
        callback(text);
    },files,indices);
}
function expand(sourceCode, options, callback, files, indices) {`);
 source=replace(source,'let includeContent = options.includesShadersStore[includeFile];',
  '$&\n            files.set(includeFile,includeContent);');
 source=replace(source,'maxIndex = options.indexParameters[indexSplits[1]];',
  '$&\n                        indices.set(indexSplits[1],maxIndex);');
 source=replace(source,'ProcessIncludes(returnValue.toString(), options, callback);',
  'expand(returnValue.toString(), options, callback, files, indices);');
 source=replace(source,'ProcessIncludes(parts.join(""), options, callback);',
  'expand(parts.join(""), options, callback, files, indices);');
 return replace(source,'cursor.lines = sourceCode.split("\\n");',`
    const lines = scanned.get(sourceCode);
    if (lines) cursor._lines = lines.slice();
    else {
        cursor.lines = sourceCode.split("\\n");
        remember(scanned,sourceCode,cursor._lines.slice());
    }`);
}
