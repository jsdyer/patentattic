export function values(series,left,right,share){
  return Object.keys(series.years).sort().map(year=>{
    const row=series.years[year];
    const at=k=>row[k]==null?null:share?row._T>0?100*row[k]/row._T:null:row[k];
    return {year:Number(year),left:at(left),right:at(right),total:row._T};
  });
}
export const high=(rows,key)=>rows.reduce((best,row)=>row[key]!=null&&(!best||row[key]>best[key])?row:best,null);
export function rank(series,year,fields){
  return Object.entries(series.years[year]).filter(([k])=>k.startsWith('WIPO_'))
    .map(([k,n])=>({key:k,name:fields[k],n})).sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name));
}
export function points(rows,key,width,height,max){
  let open=false;
  return rows.map((r,i)=>{
    if(r[key]==null){open=false;return ''}
    const cmd=open?'L':'M';open=true;
    return cmd+(width*i/Math.max(1,rows.length-1)).toFixed(2)+' '+(height-height*r[key]/(max||1)).toFixed(2);
  }).join(' ');
}
