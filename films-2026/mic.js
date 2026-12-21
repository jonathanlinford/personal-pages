class Voice extends AudioWorkletProcessor {
  constructor(){super();this.ratio=sampleRate/16000;this.n=0;this.sum=0;this.phase=0;this.buffer=new Int16Array(640);this.j=0}
  process(inputs){
    const mono=inputs[0][0]
    if(mono)for(const x of mono){
      this.sum+=x;this.n++
      if(++this.phase>=this.ratio){
        this.phase-=this.ratio
        this.buffer[this.j++]=Math.max(-32768,Math.min(32767,Math.round(32768*this.sum/this.n)))
        this.n=this.sum=0
        if(this.j===this.buffer.length){this.port.postMessage(this.buffer);this.j=0}
      }
    }
    return true
  }
}
registerProcessor('voice',Voice)
