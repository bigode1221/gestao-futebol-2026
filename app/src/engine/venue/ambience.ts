// Profundidade da câmera em meia resolução para sombras de contato nas junções.
export function ambience(gl:WebGLRenderingContext,program:WebGLProgram,link:(g:WebGLRenderingContext,v:string,f:string)=>WebGLProgram){
  const pass=link(gl,`
    attribute vec3 aPosition;
    uniform mat4 camera;
    varying highp float d;
    void main(){
      gl_Position=camera*vec4(aPosition,1.);
      d=gl_Position.w;
    }`,`
    precision highp float;
    varying highp float d;
    void main(){
      float h=d*.5;
      gl_FragColor=vec4(floor(h)/255.,fract(h),0.,1.);
    }`)
  const attr=gl.getAttribLocation(pass,'aPosition'),camera=gl.getUniformLocation(pass,'camera')
  const map=gl.createTexture(),fbo=gl.createFramebuffer(),depth=gl.createRenderbuffer()
  let w=0,h=0
  const screen=gl.getUniformLocation(program,'uScreen')
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program,'uDepth'),4)
  return {
    draw(matrix:Float32Array,paint:()=>void) {
      const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
      if(w!==Math.ceil(W*.6)||h!==Math.ceil(H*.6)){
        w=Math.ceil(W*.6);h=Math.ceil(H*.6)
        gl.activeTexture(gl.TEXTURE4)
        gl.bindTexture(gl.TEXTURE_2D,map)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
        for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
        for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
        gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
        gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0)
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
        gl.activeTexture(gl.TEXTURE0)
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
          gl.bindFramebuffer(gl.FRAMEBUFFER,null)
          throw new Error('Memória insuficiente para a iluminação do complexo')
        }
      }
      gl.viewport(0,0,w,h)
      gl.clearColor(1,1,1,1)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.useProgram(pass)
      gl.uniformMatrix4fv(camera,false,matrix)
      gl.vertexAttribPointer(attr,3,gl.FLOAT,false,24,0)
      gl.enableVertexAttribArray(attr)
      paint()
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      gl.useProgram(program)
      gl.uniform2f(screen,W,H)
    },
    dispose(){
      gl.deleteTexture(map);gl.deleteProgram(pass);gl.deleteFramebuffer(fbo);gl.deleteRenderbuffer(depth)
    }
  }
}

// Ruído periódico de várias escalas para as nuvens, as copas e os materiais.
export function surfaceNoise(gl:WebGLRenderingContext,program:WebGLProgram){
  const data=new Uint8Array(512*512*4),map=gl.createTexture()
  let seed=43081
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  for(let channel=0;channel<4;channel++){
    const n=[8,32,128,512][channel],grid=Float32Array.from({length:n*n},rand)
    const smooth=(t:number)=>t*t*(3-2*t)
    for(let j=0;j<512;j++){
      const v=j/512*n,a=Math.floor(v),b=(a+1)%n,y=smooth(v-a)
      for(let i=0;i<512;i++){
        const u=i/512*n,c=Math.floor(u),d=(c+1)%n,x=smooth(u-c)
        const lo=grid[a*n+c]*(1-x)+grid[a*n+d]*x
        const hi=grid[b*n+c]*(1-x)+grid[b*n+d]*x
        data[(j*512+i)*4+channel]=255*(lo+(hi-lo)*y)
      }
    }
  }
  gl.activeTexture(gl.TEXTURE5)
  gl.bindTexture(gl.TEXTURE_2D,map)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.uniform1i(gl.getUniformLocation(program,'uNoise'),5)
  gl.activeTexture(gl.TEXTURE0)
  return map
}
