export function newer(tag,current){
 if(!/^v?\d+\.\d+\.\d+$/.test(tag))return false
 const a=tag.replace(/^v/,'').split('.').map(Number),b=current.split('.').map(Number)
 for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i]
 return false
}
