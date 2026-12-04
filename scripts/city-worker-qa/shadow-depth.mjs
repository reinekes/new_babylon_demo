// Read the actual shadow DEPTH_COMPONENT texture. A non-comparison sampler lets
// WebGL2 fetch each stored depth value, preserving its float bits in RGBA8UI.
export function makeDepthReader(gl,map){
  const depth=map.depthStencilTexture?._hardwareTexture?.underlyingResource;
  if(!depth)throw Error('Missing shadow-map depth texture');
  const {width,height}=map.getSize();
  function shader(type,source){
    const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  const prog=gl.createProgram();
  const vertex=shader(gl.VERTEX_SHADER,`#version 300 es
    void main(){vec2 p=gl_VertexID==0?vec2(-1,-1):gl_VertexID==1?vec2(3,-1):vec2(-1,3);gl_Position=vec4(p,0,1);}`);
  const fragment=shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;precision highp int;
    uniform highp sampler2D depthTex;
    layout(location=0) out highp uvec4 packedDepth;
    void main(){uint v=floatBitsToUint(texelFetch(depthTex,ivec2(gl_FragCoord.xy),0).r);
      packedDepth=uvec4(v&255u,(v>>8u)&255u,(v>>16u)&255u,(v>>24u)&255u);}`);
  gl.attachShader(prog,vertex);gl.attachShader(prog,fragment);gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  const vao=gl.createVertexArray(),sampler=gl.createSampler(),fb=gl.createFramebuffer(),color=gl.createTexture();
  gl.samplerParameteri(sampler,gl.TEXTURE_COMPARE_MODE,gl.NONE);
  gl.samplerParameteri(sampler,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.samplerParameteri(sampler,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  const oldTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.bindTexture(gl.TEXTURE_2D,color);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8UI,width,height);gl.bindTexture(gl.TEXTURE_2D,oldTexture);
  const oldDraw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
  if(gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete shadow copy framebuffer');
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,oldDraw);
  return ()=>{
    const oldProgram=gl.getParameter(gl.CURRENT_PROGRAM),oldVao=gl.getParameter(gl.VERTEX_ARRAY_BINDING),
      oldRead=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),oldDraw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),
      oldUnit=gl.getParameter(gl.ACTIVE_TEXTURE),viewport=gl.getParameter(gl.VIEWPORT),mask=gl.getParameter(gl.COLOR_WRITEMASK);
    gl.activeTexture(gl.TEXTURE0);
    const oldSampler=gl.getParameter(gl.SAMPLER_BINDING),oldTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);
    const caps=[gl.BLEND,gl.CULL_FACE,gl.DEPTH_TEST,gl.STENCIL_TEST,gl.SCISSOR_TEST,gl.RASTERIZER_DISCARD,gl.SAMPLE_COVERAGE,gl.SAMPLE_ALPHA_TO_COVERAGE];
    const enabled=caps.filter(cap=>gl.isEnabled(cap));
    try{
      caps.forEach(cap=>gl.disable(cap));gl.colorMask(true,true,true,true);gl.viewport(0,0,width,height);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(prog);gl.bindVertexArray(vao);
      gl.bindTexture(gl.TEXTURE_2D,depth);gl.bindSampler(0,sampler);gl.uniform1i(gl.getUniformLocation(prog,'depthTex'),0);
      gl.drawArrays(gl.TRIANGLES,0,3);
      const bytes=new Uint8Array(width*height*4);
      gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,bytes);
      const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('Shadow copy GL error '+error);
      return bytes;
    }finally{
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,oldDraw);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oldRead);
      gl.bindTexture(gl.TEXTURE_2D,oldTexture);gl.bindSampler(0,oldSampler);gl.activeTexture(oldUnit);
      gl.bindVertexArray(oldVao);gl.useProgram(oldProgram);gl.viewport(...viewport);gl.colorMask(...mask);enabled.forEach(cap=>gl.enable(cap));
    }
  };
}
