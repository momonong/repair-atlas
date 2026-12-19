// Last two modes frame the gearbox at the same scale on different devices.
// The tenth pose component interpolates between the two framing distances.
export function fanHome(mode,style,spread,close,phone){
 if(mode==='explode')return [phone?51:66,12,1,236-55*spread,0,0,0,0,spread,200,0]
 if(close)return [108,25,1,324,phone?-47:-56,0,0,0,0,0,0]
 if(mode==='run')return [107,15,1,236,-8,0,0,0,0,200,0]
 if(mode==='section'&&style==='front')return [99,9,1,230,-3,0,0,0,0,200,0]
 if(mode==='section')return [104,11,1,324,phone?-17:-27,0,0,0,0,0,0]
 return [29,12,1,232,12,0,0,0,0,200,0]
}

export const fanAnchors={
 front:[0,81,100],nut:[0,0,71],blades:[-5,42,48],rear:[0,-60,-4],
 rotor:[0,0,2],stator:[0,33,-44],drive:[0,4,-104],cover:[0,43,-129],
 pin:[0,70,-104],pivot:[0,-60,-48]
}

export function fanFraming(width,height,phone,short,view,pose){
 const spread=pose[8],frame=pose[9]
 const top=short?62+30*view.run:phone?200-51*view.whole:102+view.run*(Math.min(162,Math.max(108,.15*height))-64)
 const bottom=short?61:phone?145+50*view.whole:92
 const room=Math.max(130,height-top-bottom)
 // Follow the camera from the front grille to the selector. Leave room
 // for the 181 mm panel, including both ends, on tall phone screens.
 const panel=view.whole*Math.max(0,(pose[4]-12)/(74-12))
 const full=Math.max((405+165*panel)/width,534/room)
 const exploded=Math.max((phone?1010:1100)/width,716/room)
 const motor=Math.max((phone?296:435)/width,206/room)
 const drive=Math.max((phone?226:323)/width,207/room)
 const close=motor+(drive-motor)*view.run
 const blend=1-frame/200
 // The lens must pull back as soon as the assembly starts to separate.
 const base=full+(exploded-full)*spread+(close-full)*blend
 return {base,shift:(top-bottom)/2,width,height,top,bottom}
}
