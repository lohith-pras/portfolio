import {MathUtils} from 'three'
const {smoothstep,clamp}=MathUtils

// Screens of scrolling per unit of story, and the extra screens spent on each hold.
const travel=6,edge=.02,steps=2000
export type Hold=readonly [from:number,to:number,screens:number]

// Walks move at an even pace. Holds take more scrolling, so a normal flick can rest on a stop.
export function makePace(total:number,holds:Hold[]){
  const page=[0]
  for(let i=1;i<=steps;i++){
    const t=(i-.5)/steps*total
    let rate=travel
    for(const [from,to,screens] of holds)rate+=screens/(to-from+edge)*smoothstep(t,from-edge,from)*(1-smoothstep(t,to,to+edge))
    page.push(page[i-1]+rate*total/steps)
  }
  return {
    length:page[steps],
    toPage(story:number){
      const x=clamp(story/total,0,1)*steps,i=Math.min(steps-1,Math.floor(x))
      return page[i]+(page[i+1]-page[i])*(x-i)
    },
    toStory(screens:number){
      let low=0,high=steps
      while(high-low>1){
        const middle=(low+high)>>1
        if(page[middle]<=screens)low=middle
        else high=middle
      }
      return total*(low+clamp((screens-page[low])/(page[high]-page[low]),0,1))/steps
    }
  }
}

// The page scrolls natively. The camera follows on a critically damped spring with a top speed,
// so a hard flick plays the walk instead of cutting through it. Far jumps, such as Skip to work, cut.
export function makeGlide(){
  const lag=.2,far=3.5
  let at=-1,speed=0
  return {
    snap(){at=-1},
    follow(target:number,seconds:number){
      const gap=target-at
      if(at<0||Math.abs(gap)>far){speed=0;return at=target}
      if(seconds<=0)return at
      const reach=Math.max(2,Math.abs(gap)*2)*lag
      const change=clamp(-gap,-reach,reach),goal=at-change
      const x=2/lag*seconds,decay=1/(1+x+.48*x*x+.235*x*x*x)
      const push=(speed+2/lag*change)*seconds
      speed=(speed-2/lag*push)*decay
      at=goal+(change+push)*decay
      if(Math.abs(target-at)<.0002&&Math.abs(speed)<.002){at=target;speed=0}
      return at
    }
  }
}
