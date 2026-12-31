// Store object shapes once and group values by field. The traversal order also
// preserves nested arrays, absent fields, and the order of keys in each object.
import {strToU8, strFromU8, deflateSync, inflateSync} from 'fflate';
type Cell = null | boolean | number | string | Cell[];
export function encodeCareer(save:unknown) {
  const fields=new Map<string,number>(), layouts=new Map<string,number>();
  const names:string[]=[], shapes:number[][]=[], columns:Cell[][]=[];
  function encode(v:any):Cell {
    if(v===null || typeof v!=='object')return v;
    if(Array.isArray(v))return [null,...v.map(encode)];
    const keys=Object.keys(v);
    const row=keys.map(k=>{
      let n=fields.get(k);
      if(n===undefined){n=names.push(k)-1;fields.set(k,n);columns.push([])}
      return n;
    });
    const signature=row.join(',');
    let index=layouts.get(signature);
    if(index===undefined){index=shapes.push(row)-1;layouts.set(signature,index)}
    for(let i=0;i<row.length;i++){
      const col=columns[row[i]], offset=col.push(null)-1;
      col[offset]=encode(v[keys[i]]);
    }
    return [index];
  }
  const root=encode(save);
  return deflateSync(strToU8(JSON.stringify([names,shapes,columns,root])),{level:8});
}
export function decodeCareer(bytes:Uint8Array){
  const [fields,shapes,columns,root]=JSON.parse(strFromU8(inflateSync(bytes)));
  const cursor=columns.map(()=>0);
  function read(cell:Cell):any{
    if(!Array.isArray(cell))return cell;
    if(cell[0]===null)return cell.slice(1).map(read);
    return Object.fromEntries(shapes[Number(cell[0])].map((n:number)=>[fields[n],read(columns[n][cursor[n]++])]));
  }
  return read(root);
}
