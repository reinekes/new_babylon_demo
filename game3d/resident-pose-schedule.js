// Presentation-only screen-size budget. Root motion and simulation still run each frame.
export function residentScreenHeight(camera,point,viewportHeight,height=1.7){
 const eye=camera?.globalPosition||camera?.position;
 if(!eye||!point||!(viewportHeight>0)||!(camera.fov>0))return Infinity;
 const distance=Math.hypot(point.x-eye.x,point.y-eye.y,point.z-eye.z);
 return height*viewportHeight/(2*Math.tan(camera.fov/2)*Math.max(.01,distance));
}
export function residentPoseInterval(camera,point,viewportHeight,height=1.7,important=false){
 return important?0:residentPoseIntervalForPixels(residentScreenHeight(camera,point,viewportHeight,height));
}
export function residentPoseIntervalForPixels(pixels,slowFrame=false){
 // In a full-valley overview each body covers at most three pixels. Root motion
 // remains continuous while joint poses can be sampled less often.
 if(pixels<3)return 1/3;
 if(slowFrame&&pixels<14)return 1/4;
 if(slowFrame&&pixels<22)return 1/7;
 return pixels<12?1/10:pixels<28?1/15:0;
}
export function useResidentGeometryLOD(pixels,wasReduced,important){
 return !important&&pixels<(wasReduced?16:12);
}
export function residentPoseSlot(seconds,interval,id){
 if(!(interval>0))return null;
 let hash=0;for(const c of String(id))hash=(hash*31+c.charCodeAt(0))>>>0;
 // Spread work across frames rather than sampling the entire crowd in one spike.
 return Math.floor(seconds/interval+(hash%17)/17);
}
