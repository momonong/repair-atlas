export const dryerViews=[
 ['立體',-32,12,1,132,0,'M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10'],
 ['側面',0,4,1,132,0,'M3 7l11-3h4a4 4 0 1 1 0 8h-4L3 10zM14 12l2 9h3l-2-9'],
 ['出風口',-82,4,1,132,0,'M3 6h18v12H3ZM7 12h10M9 9l-3 3 3 3'],
 ['進風口',100,8,1,132,0,'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 3v18M3 12h18M5.5 5.5l13 13m-13 0 13-13'],
 ['握把',-55,10,2.02,106,10,'M9 2h6l3 20h-6ZM11 7h4M12 11h4M13 15h4']
]
export const dryerAnchors={
 nozzle:[-118,221,0],outlet:[-64,186,0],barrel:[-35,248,0],
 coil:[-30,232,9],mica:[-36,207,9],thermostat:[-1,181,10],
 motor:[32,207,16],rotor:[66,233,13],filter:[99,225,0],body:[55,260,0]
}

export function dryerHome(mode,style,s,close,phone){
 if(mode==='explode')return [-19,12,1,132-20*s,0,0,0,-19*s,s,200,0]
 if(mode==='section'&&style==='front')return [-11,8,1,132,0,0,0,-9,0,200,0]
 if(mode==='section')return [-11,9,1,phone?156:211,0,0,0,-13,0,0,0]
 if(mode==='run')return [-6,8,1,close?206:phone?149:181,0,0,0,close?-4:-33,0,0,0]
 return [...dryerViews[0].slice(1,6),0,0,0,0,200,0]
}

export function dryerFraming(w,h,phone,short,view,pose){
 const top=short?63:phone?203-53*view.whole:100
 const bottom=short?62:phone?144+50*view.whole:90
 const room=Math.max(130,h-top-bottom)
 const full=Math.max(323/w,315/room)
 const exploded=Math.max((phone?720:855)/w,385/room)
 const duct=Math.max((phone?287:385)/w,166/room)
 const running=Math.max((403-(phone?247:163)*view.close)/w,179/room)
 const close=duct+(running-duct)*view.run
 const base=full+(exploded-full)*pose[8]+(close-full)*(1-pose[9]/200)
 return {base,shift:(top-bottom)/2}
}
