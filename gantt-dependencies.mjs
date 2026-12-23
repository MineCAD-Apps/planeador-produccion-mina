// Coordinates are CSS pixels in the timeline, keeping bends and arrowheads the
// same size at every Gantt scale. This only draws the existing schedule links.
export function dependencyPath(from,to){
 if(!from||!to||![from.x,from.y,to.x,to.y].every(Number.isFinite))return null;
 const p=v=>Number(v.toFixed(2)),x1=p(from.x),y1=p(from.y),x2=p(to.x),y2=p(to.y);
 if(x2-x1>=24){const bend=p(x1+Math.min(18,(x2-x1)/2));return `M ${x1} ${y1} H ${bend} V ${y2} H ${x2}`;}
 const out=p(x1+12),enter=p(x2-12),gap=p(y1+(y2>=y1?18:-18));
 return `M ${x1} ${y1} H ${out} V ${gap} H ${enter} V ${y2} H ${x2}`;
}
