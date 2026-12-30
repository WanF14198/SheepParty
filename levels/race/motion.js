'use strict';
(function(R){
// The component of gravity towards the physical right edge of the screen.
// This remains continuous when the device pitches through 90 degrees.
function roll(beta,gamma,rotation){
  if(!Number.isFinite(beta)||!Number.isFinite(gamma))return null;
  const rad=Math.PI/180;
  const gx=Math.sin(gamma*rad)*Math.cos(beta*rad);
  const gy=Math.sin(beta*rad);
  const side=gx*Math.cos(rotation*rad)+gy*Math.sin(rotation*rad);
  return Math.asin(Math.min(1,Math.max(-1,side)))/rad
}
function screenAngle(){
  const angle=window.screen?.orientation?.angle;
  const raw=Number.isFinite(angle)?angle:(window.orientation||0);
  return ((raw%360)+360)%360
}
class Motion {
  constructor(){
    this.touch=navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches;
    this.use=this.touch;
    this.active=false;this.busy=false;this.wait=0;this.raw=null;this.center=0;
    this.filtered=0;this.output=0;this.failure='';this.notice='';this.noticeTime=0;
    this.sample=e=>{
      if(!this.active)return;
      const angle=screenAngle();
      if(angle!==this.angle)this.rezero(angle,.28);
      const value=roll(e.beta,e.gamma,angle);
      if(this.settle>0){if(value!==null)this.pending=value;return}
      if(value===null)return;
      if(this.raw===null){this.center=value;this.cal=.22;this.total=value;this.n=1}
      else if(this.cal>0){this.total+=value;this.n++;this.center=this.total/this.n}
      this.raw=value;this.silence=0
    }
  }
  rezero(angle,delay=0){
    this.angle=angle;this.settle=delay;this.pending=null;this.wait=2.15+delay;
    this.raw=null;this.filtered=0;this.output=0;this.cal=0;this.silence=0
  }
  stop(){
    window.removeEventListener('deviceorientation',this.sample);
    this.active=false;this.filtered=0;this.output=0;this.raw=null;this.wait=0
  }
  alert(msg,time=2.3){this.notice=msg;this.noticeTime=time}
  fail(msg){
    this.stop();this.use=false;this.failure=msg;this.alert(msg+'，已切回按键',3.3)
  }
  // Call directly from a user tap. Some mobile browsers require activation.
  async enable(){
    if(this.busy)return;
    this.stop();this.failure='';this.noticeTime=0;
    if(!this.use)return;
    if(!window.isSecureContext){this.fail('体感需要 HTTPS');return}
    const source=window.DeviceOrientationEvent;
    if(!source){this.fail('设备未提供体感');return}
    this.busy=true;
    try{
      if(typeof source.requestPermission==='function'){
        const status=await source.requestPermission();
        if(status!=='granted'){this.fail('未授权体感');return}
      }
      this.active=true;this.rezero(screenAngle());
      window.addEventListener('deviceorientation',this.sample,{passive:true})
    }catch{this.fail('无法启用体感')}
    finally{this.busy=false}
  }
  resetCenter(){
    if(this.raw===null)return;
    this.center=this.raw;this.filtered=0;this.output=0;this.cal=0;this.alert('已校准方向',1.25)
  }
  update(dt){
    this.noticeTime=Math.max(0,this.noticeTime-dt);
    if(!this.active)return;
    if(this.angle!==screenAngle())this.rezero(screenAngle(),.28);
    this.settle=Math.max(0,this.settle-dt);
    if(this.settle===0&&this.pending!==null&&this.raw===null){
      this.raw=this.center=this.total=this.pending;this.n=1;this.cal=.22;this.pending=null
    }
    if(this.raw===null){
      this.wait-=dt;
      if(this.wait<=0)this.fail('未收到体感信号');
      return
    }
    if(this.cal>0){this.cal-=dt;return}
    // Some devices stop dispatching while motionless. Don't abandon a neutral
    // reading, but never keep steering on a stale tilt indefinitely.
    this.silence+=dt;
    if(this.silence>.85 && Math.abs(this.raw-this.center)>2.8){
      this.filtered*=Math.exp(-dt*10);
      this.output=Math.abs(this.filtered)<.01?0:this.filtered;
      if(this.silence>=2.15)this.fail('体感信号中断');
      return
    }
    const delta=this.raw-this.center;
    // Suppress small shakes, then blend towards full lock at 23 degrees.
    const value=Math.sign(delta)*Math.min(1,Math.max(0,(Math.abs(delta)-2.8)/20.2));
    this.filtered+=(value-this.filtered)*(1-Math.exp(-dt*14));
    this.output=Math.abs(this.filtered)<.01?0:this.filtered
  }
}
R.Motion=Motion;
})(window.SheepRace);
